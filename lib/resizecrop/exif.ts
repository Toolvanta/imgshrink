// EXIF orientation: the 8 orientation values as 2x2 matrices, composing edits, and patching the tag in a JPEG. No DOM.

/** Matrix [a, b, c, d] mapping stored pixel coordinates to displayed ones: x' = a*x + b*y, y' = c*x + d*y (y points down). */
type Matrix = [number, number, number, number];

const MATRIX: Record<number, Matrix> = {
  1: [1, 0, 0, 1],
  2: [-1, 0, 0, 1], // mirror horizontal
  3: [-1, 0, 0, -1], // rotate 180
  4: [1, 0, 0, -1], // mirror vertical
  5: [0, 1, 1, 0], // transpose
  6: [0, -1, 1, 0], // rotate 90 clockwise
  7: [0, -1, -1, 0], // transverse
  8: [0, 1, -1, 0], // rotate 90 counter-clockwise
};

export type Edit = "cw" | "ccw" | "180" | "flipH" | "flipV";
const EDIT_MATRIX: Record<Edit, Matrix> = {
  cw: MATRIX[6],
  ccw: MATRIX[8],
  "180": MATRIX[3],
  flipH: MATRIX[2],
  flipV: MATRIX[4],
};

const mul = (p: Matrix, q: Matrix): Matrix => [
  p[0] * q[0] + p[1] * q[2],
  p[0] * q[1] + p[1] * q[3],
  p[2] * q[0] + p[3] * q[2],
  p[2] * q[1] + p[3] * q[3],
];

function toOrientation(m: Matrix): number {
  for (const [o, mm] of Object.entries(MATRIX)) {
    if (mm.every((v, i) => v === m[i])) return Number(o);
  }
  return 1;
}

export function matrixOf(orientation: number): Matrix {
  return MATRIX[orientation] ?? MATRIX[1];
}

/** Orientation that results from applying `second` after `first` (both EXIF values 1-8). */
export function combineOrientation(first: number, second: number): number {
  return toOrientation(mul(matrixOf(second), matrixOf(first)));
}

/** Orientation after applying an edit (rotate, flip) to an image that currently has `current`. */
export function applyEdit(current: number, edit: Edit): number {
  return toOrientation(mul(EDIT_MATRIX[edit], matrixOf(current)));
}

/** True when the orientation swaps width and height (5-8). */
export function swapsAxes(orientation: number): boolean {
  return orientation >= 5 && orientation <= 8;
}

/** Canvas transform [a, b, c, d, e, f] that draws an upright source of w x h in the given orientation. */
export function canvasTransform(orientation: number, w: number, h: number): [number, number, number, number, number, number] {
  const [a, b, c, d] = matrixOf(orientation);
  // Canvas setTransform(a, b, c, d, e, f): x' = a*x + c*y + e, y' = b*x + d*y + f (note the transposed layout).
  const ca = a;
  const cb = c;
  const cc = b;
  const cd = d;
  const corners = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => [a * x + b * y, c * x + d * y]);
  const minX = Math.min(...corners.map((p) => p[0]));
  const minY = Math.min(...corners.map((p) => p[1]));
  return [ca, cb, cc, cd, -minX + 0, -minY + 0];
}

// ------------------------------------------------------------------ JPEG bytes

type ExifLocation = { segStart: number; segEnd: number; tiff: number; little: boolean; tagOffset: number | null };

function findExif(jpeg: Uint8Array): ExifLocation | null {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return null;
  let pos = 2;
  while (pos + 4 <= jpeg.length && jpeg[pos] === 0xff) {
    const marker = jpeg[pos + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const len = (jpeg[pos + 2] << 8) | jpeg[pos + 3];
    if (marker === 0xe1 && jpeg[pos + 4] === 0x45 && jpeg[pos + 5] === 0x78 && jpeg[pos + 6] === 0x69 && jpeg[pos + 7] === 0x66) {
      const tiff = pos + 10;
      const little = jpeg[tiff] === 0x49;
      const view = new DataView(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength);
      const u16 = (o: number) => view.getUint16(o, little);
      const u32 = (o: number) => view.getUint32(o, little);
      const segEnd = pos + 2 + len;
      let tagOffset: number | null = null;
      if (tiff + 8 <= jpeg.length) {
        const ifd = tiff + u32(tiff + 4);
        if (ifd + 2 <= jpeg.length) {
          const count = u16(ifd);
          for (let i = 0; i < count; i++) {
            const e = ifd + 2 + i * 12;
            if (e + 12 > jpeg.length) break;
            if (u16(e) === 0x0112) {
              tagOffset = e + 8;
              break;
            }
          }
        }
      }
      return { segStart: pos, segEnd, tiff, little, tagOffset };
    }
    pos += 2 + len;
  }
  return null;
}

/** Reads the EXIF orientation (1-8) from a JPEG, or 1 when missing. */
export function readJpegOrientation(jpeg: Uint8Array): number {
  const loc = findExif(jpeg);
  if (!loc || loc.tagOffset === null) return 1;
  const view = new DataView(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength);
  const v = view.getUint16(loc.tagOffset, loc.little);
  return v >= 1 && v <= 8 ? v : 1;
}

/**
 * Writes the EXIF orientation of a JPEG without touching the pixel data (lossless rotate).
 * Patches an existing tag in place; otherwise replaces/inserts a minimal EXIF segment holding only the orientation.
 */
export function setJpegOrientation(jpeg: Uint8Array, orientation: number): Uint8Array {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const o = orientation >= 1 && orientation <= 8 ? orientation : 1;
  const loc = findExif(jpeg);
  if (loc && loc.tagOffset !== null) {
    const out = jpeg.slice();
    new DataView(out.buffer).setUint16(loc.tagOffset, o, loc.little);
    return out;
  }
  const seg = new Uint8Array([
    0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // APP1 "Exif\0\0"
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // big-endian TIFF header, IFD0 at 8
    0x00, 0x01, // one entry
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, o, 0x00, 0x00, // Orientation, SHORT, 1 value
    0x00, 0x00, 0x00, 0x00, // no next IFD
  ]);
  const head = loc ? jpeg.subarray(0, loc.segStart) : jpeg.subarray(0, 2);
  const tail = loc ? jpeg.subarray(loc.segEnd) : jpeg.subarray(2);
  const out = new Uint8Array(head.length + seg.length + tail.length);
  out.set(head, 0);
  out.set(seg, head.length);
  out.set(tail, head.length + seg.length);
  return out;
}

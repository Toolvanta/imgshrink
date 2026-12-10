// Writes print resolution (DPI) into JPEG (JFIF density) and PNG (pHYs chunk) files. No DOM.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function clampDpi(dpi: number): number {
  return Math.min(65535, Math.max(1, Math.round(dpi)));
}

/**
 * Sets the density of a JPEG. Edits an existing JFIF APP0 segment in place, or inserts one after SOI.
 * Returns the input unchanged when it is not a JPEG.
 */
export function setJpegDpi(jpeg: Uint8Array, dpi: number): Uint8Array {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const d = clampDpi(dpi);
  const isJfif =
    jpeg.length > 18 &&
    jpeg[2] === 0xff &&
    jpeg[3] === 0xe0 &&
    jpeg[6] === 0x4a &&
    jpeg[7] === 0x46 &&
    jpeg[8] === 0x49 &&
    jpeg[9] === 0x46 &&
    jpeg[10] === 0;
  if (isJfif) {
    const out = jpeg.slice();
    out[13] = 1; // units: dots per inch
    out[14] = d >> 8;
    out[15] = d & 0xff;
    out[16] = d >> 8;
    out[17] = d & 0xff;
    return out;
  }
  const seg = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, d >> 8, d & 0xff, d >> 8, d & 0xff, 0x00, 0x00,
  ]);
  const out = new Uint8Array(jpeg.length + seg.length);
  out.set(jpeg.subarray(0, 2), 0);
  out.set(seg, 2);
  out.set(jpeg.subarray(2), 2 + seg.length);
  return out;
}

/** Reads the DPI of a JFIF JPEG (null when absent or not in dots per inch). */
export function readJpegDpi(jpeg: Uint8Array): number | null {
  if (jpeg.length < 18 || jpeg[2] !== 0xff || jpeg[3] !== 0xe0 || jpeg[6] !== 0x4a) return null;
  if (jpeg[13] !== 1) return null;
  return (jpeg[14] << 8) | jpeg[15];
}

/** Builds a PNG pHYs chunk (length + type + data + CRC) for the given DPI. */
export function pngPhysChunk(dpi: number): Uint8Array {
  const ppm = Math.round(clampDpi(dpi) / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  return chunk;
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Sets the density of a PNG by replacing or inserting a pHYs chunk right after IHDR. */
export function setPngDpi(png: Uint8Array, dpi: number): Uint8Array {
  if (png.length < 33 || PNG_SIG.some((b, i) => png[i] !== b)) return png;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const phys = pngPhysChunk(dpi);
  const ihdrEnd = 8 + 12 + view.getUint32(8); // signature + IHDR chunk
  const parts: Uint8Array[] = [png.subarray(0, ihdrEnd), phys];
  let pos = ihdrEnd;
  while (pos + 12 <= png.length) {
    const len = view.getUint32(pos);
    const type = String.fromCharCode(png[pos + 4], png[pos + 5], png[pos + 6], png[pos + 7]);
    const end = pos + 12 + len;
    if (type !== "pHYs") parts.push(png.subarray(pos, Math.min(end, png.length)));
    pos = end;
  }
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Reads the DPI of a PNG from its pHYs chunk (null when absent). */
export function readPngDpi(png: Uint8Array): number | null {
  if (png.length < 33) return null;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let pos = 8;
  while (pos + 12 <= png.length) {
    const len = view.getUint32(pos);
    const type = String.fromCharCode(png[pos + 4], png[pos + 5], png[pos + 6], png[pos + 7]);
    if (type === "pHYs" && png[pos + 16] === 1) return Math.round(view.getUint32(pos + 8) * 0.0254);
    pos += 12 + len;
  }
  return null;
}

/** Applies DPI metadata to an encoded blob when its format supports it (JPEG, PNG). */
export async function withDpi(blob: Blob, dpi: number): Promise<Blob> {
  if (blob.type !== "image/jpeg" && blob.type !== "image/png") return blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const out = blob.type === "image/jpeg" ? setJpegDpi(bytes, dpi) : setPngDpi(bytes, dpi);
  return new Blob([out as BlobPart], { type: blob.type });
}

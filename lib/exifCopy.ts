/** Pure-TS JPEG EXIF/APP segment reader, orientation reset, and copier. */

function isExifApp1(seg: Uint8Array): boolean {
  return (
    seg.length >= 18 &&
    seg[0] === 0xff &&
    seg[1] === 0xe1 &&
    seg[4] === 0x45 &&
    seg[5] === 0x78 &&
    seg[6] === 0x69 &&
    seg[7] === 0x66 &&
    seg[8] === 0 &&
    seg[9] === 0
  );
}

function readU16(view: DataView, off: number, le: boolean): number {
  return view.getUint16(off, le);
}

function readU32(view: DataView, off: number, le: boolean): number {
  return view.getUint32(off, le);
}

function parseExifDateString(raw: string): Date | null {
  const m = raw.trim().match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const d = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
    Number(m[6]),
  );
  return Number.isNaN(d.getTime()) ? null : d;
}

function readAscii(bytes: Uint8Array, start: number, count: number): string {
  let out = "";
  const end = Math.min(bytes.length, start + count);
  for (let i = start; i < end; i++) {
    if (bytes[i] === 0) break;
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/** Splits JPEG APP segments (APP1/APP2/...) before SOS (`0xFF 0xDA`). */
export function extractJpegMetadataSegments(jpeg: Uint8Array): Uint8Array[] {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return [];
  const segs: Uint8Array[] = [];
  let pos = 2;
  while (pos + 4 <= jpeg.length) {
    if (jpeg[pos] !== 0xff) break;
    const marker = jpeg[pos + 1];
    if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      pos += 2;
      continue;
    }
    const len = (jpeg[pos + 2] << 8) | jpeg[pos + 3];
    const total = 2 + len;
    if (len < 2 || pos + total > jpeg.length) break;
    // Keep APP1 (EXIF/XMP) and APP2 (ICC color profile)
    if (marker === 0xe1 || marker === 0xe2) {
      segs.push(jpeg.slice(pos, pos + total));
    }
    pos += total;
  }
  return segs;
}

/** Resets EXIF IFD0 Orientation tag (0x0112) to 1 so browsers do not double-rotate already baked pixels. */
export function resetExifOrientationTo1(app1Segment: Uint8Array): Uint8Array {
  if (!isExifApp1(app1Segment)) return app1Segment;
  const copy = new Uint8Array(app1Segment);
  const tiffStart = 10;
  const le = copy[tiffStart] === 0x49 && copy[tiffStart + 1] === 0x49;
  const be = copy[tiffStart] === 0x4d && copy[tiffStart + 1] === 0x4d;
  if (!le && !be) return copy;

  const view = new DataView(copy.buffer, tiffStart, copy.length - tiffStart);
  const ifd0Off = readU32(view, 4, le);
  if (ifd0Off + 2 > view.byteLength) return copy;
  const count = readU16(view, ifd0Off, le);
  for (let i = 0; i < count; i++) {
    const entry = ifd0Off + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = readU16(view, entry, le);
    if (tag === 0x0112) {
      view.setUint16(entry + 8, 1, le);
      break;
    }
  }
  return copy;
}

/** Injects saved APP1/APP2 metadata segments into a freshly canvas-encoded JPEG (resetting orientation to 1). */
export function injectJpegMetadataSegments(
  encodedJpeg: Uint8Array,
  segments: Uint8Array[],
): Uint8Array {
  if (encodedJpeg.length < 4 || encodedJpeg[0] !== 0xff || encodedJpeg[1] !== 0xd8 || !segments.length) {
    return encodedJpeg;
  }
  const normalized = segments.map(resetExifOrientationTo1);
  // Skip SOI + any fresh APP0 JFIF header if we insert after SOI (keeping APP0 right after SOI is valid too, actually insert after APP0 if present)
  let insertAt = 2;
  if (encodedJpeg[2] === 0xff && encodedJpeg[3] === 0xe0 && encodedJpeg.length >= 6) {
    const app0Len = (encodedJpeg[4] << 8) | encodedJpeg[5];
    if (2 + 2 + app0Len <= encodedJpeg.length) insertAt = 4 + app0Len;
  }

  let extraLen = 0;
  for (const s of normalized) extraLen += s.length;
  const out = new Uint8Array(encodedJpeg.length + extraLen);
  out.set(encodedJpeg.subarray(0, insertAt), 0);
  let cursor = insertAt;
  for (const s of normalized) {
    out.set(s, cursor);
    cursor += s.length;
  }
  out.set(encodedJpeg.subarray(insertAt), cursor);
  return out;
}

/** Reads EXIF DateTimeOriginal (0x9003) or ModifyDate (0x0132) from a JPEG buffer. */
export function readJpegDateTaken(jpeg: Uint8Array): Date | null {
  const segs = extractJpegMetadataSegments(jpeg);
  const exifSeg = segs.find(isExifApp1);
  if (!exifSeg) return null;

  const tiffStart = 10;
  const le = exifSeg[tiffStart] === 0x49 && exifSeg[tiffStart + 1] === 0x49;
  const be = exifSeg[tiffStart] === 0x4d && exifSeg[tiffStart + 1] === 0x4d;
  if (!le && !be) return null;

  const view = new DataView(exifSeg.buffer, exifSeg.byteOffset + tiffStart, exifSeg.length - tiffStart);
  const readStrFromEntry = (entry: number): Date | null => {
    const count = readU32(view, entry + 4, le);
    const valOff = count <= 4 ? entry + 8 : readU32(view, entry + 8, le);
    if (valOff + Math.min(count, 24) > view.byteLength) return null;
    const raw = readAscii(
      new Uint8Array(exifSeg.buffer, exifSeg.byteOffset + tiffStart, exifSeg.length - tiffStart),
      valOff,
      count,
    );
    return parseExifDateString(raw);
  };

  const ifd0Off = readU32(view, 4, le);
  if (ifd0Off + 2 > view.byteLength) return null;
  const count0 = readU16(view, ifd0Off, le);
  let modifyDate: Date | null = null;
  let exifIfdOff = 0;

  for (let i = 0; i < count0; i++) {
    const entry = ifd0Off + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = readU16(view, entry, le);
    if (tag === 0x0132) modifyDate = readStrFromEntry(entry);
    else if (tag === 0x8769) exifIfdOff = readU32(view, entry + 8, le);
  }

  if (exifIfdOff > 0 && exifIfdOff + 2 <= view.byteLength) {
    const countE = readU16(view, exifIfdOff, le);
    for (let i = 0; i < countE; i++) {
      const entry = exifIfdOff + 2 + i * 12;
      if (entry + 12 > view.byteLength) break;
      const tag = readU16(view, entry, le);
      if (tag === 0x9003 || tag === 0x9004) {
        const dt = readStrFromEntry(entry);
        if (dt) return dt;
      }
    }
  }
  return modifyDate;
}

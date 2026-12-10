/** Pure TypeScript BMP and ICO codecs for browser image tools (zero external dependencies). */

export type DecodedRgba = { width: number; height: number; data: Uint8ClampedArray };

export function isBmpSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 26 && bytes[0] === 0x42 && bytes[1] === 0x4d;
}

export function isIcoSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 6 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0;
}

/** Decodes uncompressed 24-bit or 32-bit Windows BMP (BI_RGB / BI_BITFIELDS alpha) into RGBA. */
export function decodeBmp(bytes: Uint8Array): DecodedRgba {
  if (!isBmpSignature(bytes)) throw new Error("Not a valid BMP file.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(10, true);
  const dibSize = view.getUint32(14, true);
  if (dibSize < 40 || bytes.length < 14 + dibSize) throw new Error("Unsupported BMP header.");
  const width = view.getInt32(18, true);
  const rawHeight = view.getInt32(22, true);
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  const bpp = view.getUint16(28, true);
  const compression = view.getUint32(30, true);
  if (width <= 0 || height <= 0 || width > 16384 || height > 16384) throw new Error("Invalid BMP dimensions.");
  if ((bpp !== 24 && bpp !== 32) || (compression !== 0 && compression !== 3)) {
    throw new Error(`Unsupported ${bpp}-bit BMP encoding (only 24-bit and 32-bit RGB/RGBA BMP are supported).`);
  }

  const out = new Uint8ClampedArray(width * height * 4);
  const bytesPerPixel = bpp / 8;
  const rowStride = Math.floor((bpp * width + 31) / 32) * 4;

  for (let y = 0; y < height; y++) {
    const srcRow = topDown ? y : height - 1 - y;
    const rowStart = pixelOffset + srcRow * rowStride;
    for (let x = 0; x < width; x++) {
      const si = rowStart + x * bytesPerPixel;
      const di = (y * width + x) * 4;
      if (si + bytesPerPixel > bytes.length) break;
      out[di] = bytes[si + 2];
      out[di + 1] = bytes[si + 1];
      out[di + 2] = bytes[si];
      out[di + 3] = bpp === 32 ? bytes[si + 3] : 255;
    }
  }
  return { width, height, data: out };
}

/** Encodes RGBA pixels into an uncompressed 24-bit Windows BMP (composite over optional background). */
export function encodeBmp24(rgba: Uint8ClampedArray, width: number, height: number, bg: [number, number, number] = [255, 255, 255]): Uint8Array {
  const rowStride = Math.floor((24 * width + 31) / 32) * 4;
  const pixelBytes = rowStride * height;
  const headerSize = 54;
  const out = new Uint8Array(headerSize + pixelBytes);
  const view = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  view.setUint32(2, headerSize + pixelBytes, true);
  view.setUint32(10, headerSize, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelBytes, true);

  for (let y = 0; y < height; y++) {
    const dstRow = height - 1 - y;
    const rowStart = headerSize + dstRow * rowStride;
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const a = rgba[si + 3] / 255;
      const di = rowStart + x * 3;
      out[di] = Math.round(rgba[si + 2] * a + bg[2] * (1 - a));
      out[di + 1] = Math.round(rgba[si + 1] * a + bg[1] * (1 - a));
      out[di + 2] = Math.round(rgba[si] * a + bg[0] * (1 - a));
    }
  }
  return out;
}

export type IcoImageEntry = { width: number; height: number; pngBytes: Uint8Array };

/** Builds a valid Windows multi-resolution `.ico` file from PNG-encoded icon frames. */
export function encodeIco(entries: IcoImageEntry[]): Uint8Array {
  if (!entries.length) throw new Error("Provide at least one icon size.");
  const count = entries.length;
  const headerLen = 6 + count * 16;
  let total = headerLen;
  for (const e of entries) total += e.pngBytes.length;

  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, count, true);

  let offset = headerLen;
  for (let i = 0; i < count; i++) {
    const e = entries[i];
    const dir = 6 + i * 16;
    out[dir] = e.width >= 256 ? 0 : e.width;
    out[dir + 1] = e.height >= 256 ? 0 : e.height;
    out[dir + 2] = 0;
    out[dir + 3] = 0;
    view.setUint16(dir + 4, 1, true);
    view.setUint16(dir + 6, 32, true);
    view.setUint32(dir + 8, e.pngBytes.length, true);
    view.setUint32(dir + 12, offset, true);
    out.set(e.pngBytes, offset);
    offset += e.pngBytes.length;
  }
  return out;
}

export type ExtractedIcoFrame = { width: number; height: number; bpp: number; isPng: boolean; payload: Uint8Array };

/** Reads directory entries from an `.ico` buffer, returning frames sorted largest-first. */
export function parseIcoFrames(bytes: Uint8Array): ExtractedIcoFrame[] {
  if (!isIcoSignature(bytes)) throw new Error("Not a valid ICO file.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint16(4, true);
  const frames: ExtractedIcoFrame[] = [];
  for (let i = 0; i < count; i++) {
    const dir = 6 + i * 16;
    if (dir + 16 > bytes.length) break;
    const width = bytes[dir] === 0 ? 256 : bytes[dir];
    const height = bytes[dir + 1] === 0 ? 256 : bytes[dir + 1];
    const bpp = view.getUint16(dir + 6, true);
    const size = view.getUint32(dir + 8, true);
    const offset = view.getUint32(dir + 12, true);
    if (offset + size > bytes.length || size < 8) continue;
    const payload = bytes.slice(offset, offset + size);
    const isPng = payload[0] === 0x89 && payload[1] === 0x50 && payload[2] === 0x4e && payload[3] === 0x47;
    frames.push({ width, height, bpp, isPng, payload });
  }
  return frames.sort((a, b) => b.width * b.height - a.width * a.height);
}

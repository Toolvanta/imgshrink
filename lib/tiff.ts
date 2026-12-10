export interface DecodedTiff {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

export function isTiffSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  const le = bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 42 && bytes[3] === 0;
  const be = bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0 && bytes[3] === 42;
  return le || be;
}

function readU16(view: DataView, off: number, le: boolean): number {
  return view.getUint16(off, le);
}

function readU32(view: DataView, off: number, le: boolean): number {
  return view.getUint32(off, le);
}

const TYPE_SIZE: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
};

function readTagValues(
  view: DataView,
  entryOffset: number,
  le: boolean,
): number[] {
  const type = readU16(view, entryOffset + 2, le);
  const count = readU32(view, entryOffset + 4, le);
  const elemSize = TYPE_SIZE[type] ?? 1;
  const totalBytes = count * elemSize;
  const dataOffset = totalBytes <= 4 ? entryOffset + 8 : readU32(view, entryOffset + 8, le);
  const out: number[] = [];

  for (let i = 0; i < count; i++) {
    const pos = dataOffset + i * elemSize;
    if (pos + elemSize > view.byteLength) break;
    if (type === 3) out.push(readU16(view, pos, le));
    else if (type === 4) out.push(readU32(view, pos, le));
    else out.push(view.getUint8(pos));
  }
  return out;
}

/**
 * Decodes baseline uncompressed TIFF images (RGB, RGBA, grayscale, or palette) in pure TypeScript.
 */
export function decodeUncompressedTiff(bytes: Uint8Array): DecodedTiff {
  if (!isTiffSignature(bytes)) {
    throw new Error("File is not a valid baseline TIFF.");
  }
  const le = bytes[0] === 0x49;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ifdOffset = readU32(view, 4, le);
  if (ifdOffset + 2 > bytes.length) {
    throw new Error("Truncated TIFF header.");
  }

  const entryCount = readU16(view, ifdOffset, le);
  const tags = new Map<number, number[]>();
  for (let i = 0; i < entryCount; i++) {
    const off = ifdOffset + 2 + i * 12;
    if (off + 12 > bytes.length) break;
    const tag = readU16(view, off, le);
    tags.set(tag, readTagValues(view, off, le));
  }

  const width = tags.get(256)?.[0] ?? 0;
  const height = tags.get(257)?.[0] ?? 0;
  const bitsPerSample = tags.get(258) ?? [8];
  const compression = tags.get(259)?.[0] ?? 1;
  const photometric = tags.get(262)?.[0] ?? 2;
  const stripOffsets = tags.get(273) ?? [];
  const samplesPerPixel = tags.get(277)?.[0] ?? bitsPerSample.length;
  const rowsPerStrip = tags.get(278)?.[0] ?? height;
  const stripByteCounts = tags.get(279) ?? [];
  const colorMap = tags.get(320) ?? [];

  if (width <= 0 || height <= 0) {
    throw new Error("TIFF missing image dimensions.");
  }
  if (compression !== 1) {
    throw new Error(
      `Compressed TIFF (compression=${compression}) is not supported locally. Convert to uncompressed TIFF, PNG, or JPG first.`,
    );
  }
  const bps = bitsPerSample[0] ?? 8;
  if (bps !== 8 && bps !== 16) {
    throw new Error(`Unsupported TIFF bit depth (${bps}-bit). Only 8-bit and 16-bit TIFFs are supported.`);
  }
  if (stripOffsets.length === 0) {
    throw new Error("TIFF contains no image strips.");
  }

  const bytesPerSample = bps === 16 ? 2 : 1;
  const rgba = new Uint8ClampedArray(width * height * 4);
  let currentRow = 0;

  for (let s = 0; s < stripOffsets.length && currentRow < height; s++) {
    const start = stripOffsets[s];
    const rowsInThisStrip = Math.min(rowsPerStrip, height - currentRow);
    const expectedLen = rowsInThisStrip * width * samplesPerPixel * bytesPerSample;
    const declaredLen = stripByteCounts[s] ?? expectedLen;
    if (start + Math.min(expectedLen, declaredLen) > bytes.length) {
      throw new Error("Truncated TIFF pixel strip.");
    }

    for (let r = 0; r < rowsInThisStrip; r++) {
      const y = currentRow + r;
      for (let x = 0; x < width; x++) {
        const pxBase = start + (r * width + x) * samplesPerPixel * bytesPerSample;
        const dst = (y * width + x) * 4;
        const sampleAt = (k: number): number => {
          if (bytesPerSample === 1) return bytes[pxBase + k];
          const raw16 = readU16(view, pxBase + k * 2, le);
          return raw16 >> 8;
        };

        if (photometric === 3 && colorMap.length >= 256 * 3) {
          const idx = sampleAt(0);
          const n = 1 << bps;
          rgba[dst] = (colorMap[idx] ?? 0) >> 8;
          rgba[dst + 1] = (colorMap[n + idx] ?? 0) >> 8;
          rgba[dst + 2] = (colorMap[n * 2 + idx] ?? 0) >> 8;
          rgba[dst + 3] = 255;
        } else if (samplesPerPixel >= 3 && (photometric === 2 || photometric === 6)) {
          rgba[dst] = sampleAt(0);
          rgba[dst + 1] = sampleAt(1);
          rgba[dst + 2] = sampleAt(2);
          rgba[dst + 3] = samplesPerPixel >= 4 ? sampleAt(3) : 255;
        } else {
          const gray = sampleAt(0);
          const v = photometric === 0 ? 255 - gray : gray;
          rgba[dst] = v;
          rgba[dst + 1] = v;
          rgba[dst + 2] = v;
          rgba[dst + 3] = samplesPerPixel >= 2 ? sampleAt(1) : 255;
        }
      }
    }
    currentRow += rowsInThisStrip;
  }

  return { width, height, rgba };
}

/**
 * Encodes an uncompressed baseline 32-bit RGBA little-endian TIFF (useful for lossless export & tests).
 */
export function encodeUncompressedTiffRgba(
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
): Uint8Array {
  const numTags = 9;
  const ifdStart = 8;
  const ifdSize = 2 + numTags * 12 + 4;
  const bpsOffset = ifdStart + ifdSize; // 4 x uint16 = 8 bytes
  const pixelOffset = bpsOffset + 8;
  const pixelBytes = width * height * 4;
  const out = new Uint8Array(pixelOffset + pixelBytes);
  const view = new DataView(out.buffer);

  out[0] = 0x49;
  out[1] = 0x49;
  view.setUint16(2, 42, true);
  view.setUint32(4, ifdStart, true);
  view.setUint16(ifdStart, numTags, true);

  let off = ifdStart + 2;
  const writeTag = (tag: number, type: number, count: number, valueOrOffset: number) => {
    view.setUint16(off, tag, true);
    view.setUint16(off + 2, type, true);
    view.setUint32(off + 4, count, true);
    if (type === 3 && count === 1) {
      view.setUint16(off + 8, valueOrOffset, true);
    } else {
      view.setUint32(off + 8, valueOrOffset, true);
    }
    off += 12;
  };

  writeTag(256, 4, 1, width);
  writeTag(257, 4, 1, height);
  writeTag(258, 3, 4, bpsOffset);
  writeTag(259, 3, 1, 1); // uncompressed
  writeTag(262, 3, 1, 2); // RGB
  writeTag(273, 4, 1, pixelOffset);
  writeTag(277, 3, 1, 4); // RGBA
  writeTag(278, 4, 1, height);
  writeTag(279, 4, 1, pixelBytes);
  view.setUint32(off, 0, true); // next IFD

  for (let i = 0; i < 4; i++) {
    view.setUint16(bpsOffset + i * 2, 8, true);
  }
  out.set(rgba.subarray(0, pixelBytes), pixelOffset);
  return out;
}

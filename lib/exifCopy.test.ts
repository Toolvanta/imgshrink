import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractJpegMetadataSegments,
  injectJpegMetadataSegments,
  readJpegDateTaken,
  resetExifOrientationTo1,
} from "./exifCopy.ts";

function buildTestJpegWithExif(orientation: number, dateStr: string): Uint8Array {
  // Minimal APP1 Exif block (little endian): IFD0 has Orientation (0x0112) + ModifyDate (0x0132)
  const app1PayloadLen = 2 + 6 + 8 + 2 + 2 * 12 + 4 + 20; // length field(2) + Exif\0\0(6) + TIFF(8) + count(2) + 2 entries(24) + next(4) + 20-byte ASCII
  const seg = new Uint8Array(2 + app1PayloadLen);
  const view = new DataView(seg.buffer);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  view.setUint16(2, app1PayloadLen, false);
  // "Exif\0\0"
  seg.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 4);
  const t = 10;
  // "II" + 42 + offset 8
  seg[t] = 0x49;
  seg[t + 1] = 0x49;
  view.setUint16(t + 2, 42, true);
  view.setUint32(t + 4, 8, true);
  // IFD0 at t + 8
  view.setUint16(t + 8, 2, true);
  // Entry 0: Orientation (0x0112), SHORT(3), count 1, value = orientation
  view.setUint16(t + 10, 0x0112, true);
  view.setUint16(t + 12, 3, true);
  view.setUint32(t + 14, 1, true);
  view.setUint16(t + 18, orientation, true);
  // Entry 1: ModifyDate (0x0132), ASCII(2), count 20, offset = 8 + 2 + 24 + 4 = 38
  view.setUint16(t + 22, 0x0132, true);
  view.setUint16(t + 24, 2, true);
  view.setUint32(t + 26, 20, true);
  view.setUint32(t + 30, 38, true);
  // next IFD = 0
  view.setUint32(t + 34, 0, true);
  // Date string at t + 38
  for (let i = 0; i < dateStr.length && i < 19; i++) {
    seg[t + 38 + i] = dateStr.charCodeAt(i);
  }
  seg[t + 38 + 19] = 0;

  // Wrap in SOI + APP1 + EOI
  const jpeg = new Uint8Array(2 + seg.length + 2);
  jpeg.set([0xff, 0xd8], 0);
  jpeg.set(seg, 2);
  jpeg.set([0xff, 0xd9], 2 + seg.length);
  return jpeg;
}

describe("exifCopy", () => {
  it("reads date taken from EXIF APP1", () => {
    const jpeg = buildTestJpegWithExif(6, "2025:08:14 09:30:15");
    const dt = readJpegDateTaken(jpeg);
    assert.ok(dt);
    assert.equal(dt.getFullYear(), 2025);
    assert.equal(dt.getMonth(), 7);
    assert.equal(dt.getDate(), 14);
  });

  it("extracts, resets Orientation to 1, and injects segments into freshly encoded JPEG", () => {
    const src = buildTestJpegWithExif(6, "2026:01:02 12:00:00");
    const segs = extractJpegMetadataSegments(src);
    assert.equal(segs.length, 1);

    const reset = resetExifOrientationTo1(segs[0]);
    const orientVal = new DataView(reset.buffer, reset.byteOffset + 10).getUint16(18, true);
    assert.equal(orientVal, 1);

    const bareJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
    const injected = injectJpegMetadataSegments(bareJpeg, segs);
    const dt = readJpegDateTaken(injected);
    assert.ok(dt);
    assert.equal(dt.getFullYear(), 2026);
  });
});

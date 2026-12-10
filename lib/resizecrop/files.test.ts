import { test } from "node:test";
import assert from "node:assert/strict";
import { crc32, pngPhysChunk, readJpegDpi, readPngDpi, setJpegDpi, setPngDpi } from "./dpi.ts";
import { applyEdit, canvasTransform, combineOrientation, readJpegOrientation, setJpegOrientation, swapsAxes } from "./exif.ts";
import { buildPdf } from "./pdf.ts";

test("CRC-32 of the standard check string", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("JPEG density: insert then edit in place", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const a = setJpegDpi(jpeg, 300);
  assert.equal(a.length, jpeg.length + 18);
  assert.equal(readJpegDpi(a), 300);
  const b = setJpegDpi(a, 72);
  assert.equal(b.length, a.length);
  assert.equal(readJpegDpi(b), 72);
  assert.equal(setJpegDpi(new Uint8Array([1, 2, 3, 4]), 300)[0], 1); // not a JPEG: unchanged
});

function tinyPng(): Uint8Array {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdr = [0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0, 0, 0, 0];
  const iend = [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
  return new Uint8Array([...sig, ...ihdr, ...iend]);
}

test("PNG pHYs chunk has a valid CRC and is replaced, not duplicated", () => {
  const chunk = pngPhysChunk(300);
  const view = new DataView(chunk.buffer);
  assert.equal(view.getUint32(0), 9);
  assert.equal(view.getUint32(8), 11811);
  assert.equal(view.getUint32(17), crc32(chunk.subarray(4, 17)));
  const a = setPngDpi(tinyPng(), 300);
  assert.equal(a.length, tinyPng().length + 21);
  assert.equal(readPngDpi(a), 300);
  const b = setPngDpi(a, 600);
  assert.equal(b.length, a.length);
  assert.equal(readPngDpi(b), 600);
  assert.equal(readPngDpi(tinyPng()), null);
});

test("EXIF orientation composes like rotate and flip", () => {
  assert.equal(applyEdit(1, "cw"), 6);
  assert.equal(applyEdit(6, "cw"), 3);
  assert.equal(applyEdit(3, "cw"), 8);
  assert.equal(applyEdit(8, "cw"), 1);
  assert.equal(applyEdit(1, "ccw"), 8);
  assert.equal(applyEdit(1, "flipH"), 2);
  assert.equal(applyEdit(1, "flipV"), 4);
  assert.equal(applyEdit(3, "180"), 1);
  assert.equal(applyEdit(2, "flipH"), 1);
  assert.equal(applyEdit(6, "flipH"), 5);
  assert.equal(combineOrientation(6, 8), 1);
  assert.equal(combineOrientation(1, 5), 5);
  assert.equal(combineOrientation(6, 6), 3);
  assert.equal(swapsAxes(6), true);
  assert.equal(swapsAxes(3), false);
});

test("canvas transform for rotate 90 clockwise", () => {
  assert.deepEqual(canvasTransform(6, 100, 50), [0, 1, -1, 0, 50, 0]);
  assert.deepEqual(canvasTransform(1, 100, 50), [1, 0, 0, 1, 0, 0]);
});

test("JPEG orientation tag is inserted, read and patched in place", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  assert.equal(readJpegOrientation(jpeg), 1);
  const a = setJpegOrientation(jpeg, 6);
  assert.equal(readJpegOrientation(a), 6);
  const b = setJpegOrientation(a, 3);
  assert.equal(b.length, a.length);
  assert.equal(readJpegOrientation(b), 3);
  assert.equal(b[0], 0xff);
  assert.equal(b[b.length - 1], 0xd9);
});

test("PDF has exact page size and a valid cross-reference table", () => {
  const fake = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = buildPdf(
    [
      { jpeg: fake, pxW: 2480, pxH: 3508, sizeMm: { w: 210, h: 297 } },
      { jpeg: fake, pxW: 2480, pxH: 3508, sizeMm: { w: 210, h: 297 } },
    ],
    "Test",
  );
  const text = new TextDecoder("latin1").decode(pdf);
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/MediaBox \[0 0 595\.276 841\.89\]/);
  const sx = Number(/startxref\n(\d+)/.exec(text)?.[1]);
  assert.ok(text.slice(sx).startsWith("xref"));
  const entries = [...text.slice(sx).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  assert.equal(entries.length, 9);
  entries.forEach((off, i) => assert.ok(text.slice(off).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
});

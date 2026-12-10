import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decodeUncompressedTiff,
  encodeUncompressedTiffRgba,
  isTiffSignature,
} from "./tiff.ts";

describe("tiff", () => {
  it("encodes and decodes baseline uncompressed RGBA TIFF", () => {
    const rgba = new Uint8ClampedArray([
      255, 176, 32, 255, 31, 111, 120, 200,
      10, 20, 30, 255, 240, 245, 250, 128,
    ]);
    const tiff = encodeUncompressedTiffRgba(2, 2, rgba);
    assert.equal(isTiffSignature(tiff), true);
    const decoded = decodeUncompressedTiff(tiff);
    assert.equal(decoded.width, 2);
    assert.equal(decoded.height, 2);
    assert.deepEqual(Array.from(decoded.rgba), Array.from(rgba));
  });

  it("rejects non-TIFF bytes cleanly", () => {
    assert.equal(isTiffSignature(new Uint8Array([1, 2, 3, 4])), false);
    assert.throws(() => decodeUncompressedTiff(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])), /not a valid baseline TIFF/);
  });
});

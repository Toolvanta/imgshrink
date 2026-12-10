import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decodeBmp,
  encodeBmp24,
  encodeIco,
  isBmpSignature,
  isIcoSignature,
  parseIcoFrames,
} from "./bmpIco.ts";

describe("bmpIco", () => {
  it("round-trips 24-bit BMP pixels cleanly", () => {
    const w = 3;
    const h = 2;
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255,
      10, 20, 30, 255, 200, 210, 220, 255, 40, 50, 60, 255,
    ]);
    const bmp = encodeBmp24(rgba, w, h);
    assert.equal(isBmpSignature(bmp), true);
    const decoded = decodeBmp(bmp);
    assert.equal(decoded.width, w);
    assert.equal(decoded.height, h);
    assert.deepEqual(Array.from(decoded.data), Array.from(rgba));
  });

  it("packages and parses multi-size PNG-wrapped ICO containers", () => {
    const fakePng16 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const fakePng32 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 4, 5, 6, 7]);
    const ico = encodeIco([
      { width: 16, height: 16, pngBytes: fakePng16 },
      { width: 32, height: 32, pngBytes: fakePng32 },
    ]);
    assert.equal(isIcoSignature(ico), true);
    const frames = parseIcoFrames(ico);
    assert.equal(frames.length, 2);
    // parseIcoFrames sorts largest-first
    assert.equal(frames[0].width, 32);
    assert.equal(frames[0].isPng, true);
    assert.deepEqual(Array.from(frames[0].payload), Array.from(fakePng32));
    assert.equal(frames[1].width, 16);
    assert.deepEqual(Array.from(frames[1].payload), Array.from(fakePng16));
  });
});

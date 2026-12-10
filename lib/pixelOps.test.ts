import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FILTER_DEFAULTS,
  applyAdjustments,
  cleanSignatureRgba,
  eraseColorToAlpha,
  findContentBounds,
  grayscalePrintRgba,
  sharpenRgba,
} from "./pixelOps.ts";

describe("pixelOps", () => {
  it("identity adjustments keep pixel RGB unchanged", () => {
    const src = new Uint8ClampedArray([120, 80, 40, 255, 255, 200, 10, 128]);
    const out = applyAdjustments(src, 2, 1, FILTER_DEFAULTS);
    assert.deepEqual(Array.from(out), Array.from(src));
  });

  it("cleanSignatureRgba whitens light paper and darkens ink on opaque white paper", () => {
    const src = new Uint8ClampedArray([
      245, 245, 242, 255, // light paper -> pure white 255
      20, 25, 60, 255,    // dark blue ink -> crisp dark
    ]);
    const out = cleanSignatureRgba(src, 2, 1, 185, 1.6);
    assert.equal(out[0], 255);
    assert.equal(out[1], 255);
    assert.equal(out[2], 255);
    assert.ok(out[4] < 15);
    assert.equal(out[7], 255);
  });

  it("eraseColorToAlpha clears matching background within tolerance", () => {
    const src = new Uint8ClampedArray([
      255, 255, 255, 255,
      250, 250, 250, 255,
      20, 120, 200, 255,
    ]);
    const out = eraseColorToAlpha(src, [255, 255, 255], 15, 0);
    assert.equal(out[3], 0);
    assert.equal(out[7], 0);
    assert.equal(out[11], 255);
  });

  it("findContentBounds finds tight non-transparent bounding box", () => {
    const src = new Uint8ClampedArray(4 * 4 * 4);
    const setOpaque = (x: number, y: number) => {
      const i = (y * 4 + x) * 4;
      src[i] = 100;
      src[i + 3] = 255;
    };
    setOpaque(1, 1);
    setOpaque(2, 2);
    assert.deepEqual(findContentBounds(src, 4, 4, "alpha", 10), { x: 1, y: 1, w: 2, h: 2 });
  });

  it("grayscalePrintRgba sets R=G=B and lightens midtones when inkSave is on", () => {
    const src = new Uint8ClampedArray([100, 100, 100, 255]);
    const plain = grayscalePrintRgba(src, { brightness: 0, contrast: 0, inkSave: false });
    const saver = grayscalePrintRgba(src, { brightness: 0, contrast: 0, inkSave: true });
    assert.equal(plain[0], 100);
    assert.equal(plain[1], 100);
    assert.equal(plain[2], 100);
    assert.ok(saver[0] > plain[0]);
  });

  it("sharpenRgba increases local center peak", () => {
    const w = 3;
    const h = 3;
    const src = new Uint8ClampedArray(w * h * 4).fill(100);
    src[(1 * w + 1) * 4] = 200;
    const out = sharpenRgba(src, w, h, 40, 1);
    assert.equal(out.length, src.length);
    assert.ok(out[(1 * w + 1) * 4] > 200);
  });
});

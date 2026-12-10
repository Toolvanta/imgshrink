import { test } from "node:test";
import assert from "node:assert/strict";
import { RATIO_PRESETS, croppedName, defaultCrop, fromFraction, outputSize, resolveRatio, toFraction, withSide } from "./crop.ts";

test("ratio presets resolve, flip and parse custom ratios", () => {
  assert.equal(resolveRatio("free", "", false), null);
  assert.equal(resolveRatio("16:9", "", false), 16 / 9);
  assert.equal(resolveRatio("16:9", "", true), 9 / 16);
  assert.equal(resolveRatio("custom", "5:4", false), 1.25);
  assert.equal(resolveRatio("custom", "nonsense", false), null);
  assert.ok(Math.abs((resolveRatio("a", "", false) as number) - 0.70710678) < 1e-6);
  assert.equal(new Set(RATIO_PRESETS.map((p) => p.id)).size, RATIO_PRESETS.length);
});

test("default crop is the largest centred box or the whole image", () => {
  assert.deepEqual(defaultCrop({ w: 4000, h: 3000 }, 1), { x: 500, y: 0, w: 3000, h: 3000 });
  assert.deepEqual(defaultCrop({ w: 400, h: 300 }, null), { x: 0, y: 0, w: 400, h: 300 });
});

test("a crop reused on another image keeps its relative position", () => {
  const f = toFraction({ x: 100, y: 50, w: 200, h: 100 }, { w: 400, h: 200 });
  assert.deepEqual(f, { x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
  assert.deepEqual(fromFraction(f, { w: 800, h: 400 }), { x: 200, y: 100, w: 400, h: 200 });
});

test("output size keeps pixels, follows one side, or is exact", () => {
  const crop = { w: 1000, h: 500 };
  assert.deepEqual(outputSize(crop, "", ""), { w: 1000, h: 500 });
  assert.deepEqual(outputSize(crop, 400, ""), { w: 400, h: 200 });
  assert.deepEqual(outputSize(crop, "", 100), { w: 200, h: 100 });
  assert.deepEqual(outputSize(crop, 400, 400), { w: 400, h: 400 });
  assert.deepEqual(outputSize(crop, 0, -3), { w: 1000, h: 500 });
});

test("typing a side clamps to the image and keeps the ratio", () => {
  const b = { w: 1000, h: 800 };
  const start = { x: 100, y: 100, w: 400, h: 400 };
  assert.deepEqual(withSide(start, "w", 600, b, 1), { x: 100, y: 100, w: 600, h: 600 });
  const big = withSide(start, "w", 5000, b, 1);
  assert.equal(big.w, 800);
  assert.equal(big.h, 800);
  assert.ok(big.x + big.w <= b.w);
  const free = withSide(start, "h", 5000, b, null);
  assert.equal(free.h, 800);
  assert.equal(free.w, 400);
  assert.equal(withSide(start, "w", 0, b, null).w, 1);
});

test("cropped file names", () => {
  assert.equal(croppedName("photo.jpg", "png"), "photo-cropped.png");
  assert.equal(croppedName("noext", "jpg"), "noext-cropped.jpg");
});

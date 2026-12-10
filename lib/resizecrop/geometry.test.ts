import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anchorPoint,
  applyRatio,
  checkOutputSize,
  clampRadius,
  clampRect,
  containDestRect,
  coverSourceRect,
  effectiveDpi,
  fitInsideBox,
  isUpscale,
  largestRatioRect,
  linkedSide,
  longestSideSize,
  mmToPt,
  mmToPx,
  moveRect,
  orientTarget,
  parseRatio,
  percentSize,
  pxToUnit,
  resizeRect,
  unitToPx,
} from "./geometry.ts";

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("unit conversions use DPI", () => {
  assert.equal(unitToPx(2, "in", 300), 600);
  near(unitToPx(2.54, "cm", 300), 300);
  near(unitToPx(25.4, "mm", 300), 300);
  assert.equal(unitToPx(800, "px", 72), 800);
  near(pxToUnit(600, "in", 300), 2);
  near(pxToUnit(300, "cm", 300), 2.54);
  assert.equal(mmToPx(35, 300), 413);
  assert.equal(mmToPx(45, 300), 531);
  near(mmToPt(210), 595.2756, 1e-3);
});

test("output size validation", () => {
  assert.equal(checkOutputSize(1080, 1080), null);
  assert.match(checkOutputSize(0, 100) ?? "", /at least 1/);
  assert.match(checkOutputSize(NaN, 100) ?? "", /at least 1/);
  assert.match(checkOutputSize(20000, 100) ?? "", /16,384/);
  assert.match(checkOutputSize(12000, 12000) ?? "", /100 megapixels/);
});

test("aspect link, percentage and longest side", () => {
  assert.equal(linkedSide("w", 500, 1000, 500), 250);
  assert.equal(linkedSide("h", 250, 1000, 500), 500);
  assert.deepEqual(percentSize(1001, 333, 50), { w: 501, h: 167 });
  assert.deepEqual(percentSize(100, 100, 400), { w: 400, h: 400 });
  assert.deepEqual(longestSideSize(4000, 3000, 1000), { w: 1000, h: 750 });
  assert.deepEqual(longestSideSize(3000, 4000, 1000), { w: 750, h: 1000 });
  assert.deepEqual(fitInsideBox(4000, 3000, 800, 800), { w: 800, h: 600 });
});

test("cover and contain rectangles with focal point", () => {
  const c = coverSourceRect(4000, 3000, 1080, 1080);
  near(c.w, 3000);
  near(c.h, 3000);
  near(c.x, 500);
  assert.equal(c.y, 0);
  assert.equal(coverSourceRect(4000, 3000, 1080, 1080, { x: 0, y: 0 }).x, 0);
  near(coverSourceRect(4000, 3000, 1080, 1080, { x: 1, y: 1 }).x, 1000);
  const z = coverSourceRect(4000, 3000, 1000, 1000, { x: 0.5, y: 0.5 }, 2);
  near(z.w, 1500);
  const ct = containDestRect(4000, 3000, 1080, 1080);
  assert.deepEqual(ct, { x: 0, y: 135, w: 1080, h: 810 });
  assert.deepEqual(anchorPoint("tl"), { x: 0, y: 0 });
  assert.deepEqual(anchorPoint("mc"), { x: 0.5, y: 0.5 });
  assert.deepEqual(anchorPoint("br"), { x: 1, y: 1 });
});

test("upscale detection and swap for portrait", () => {
  assert.equal(isUpscale(1000, 1000, 500, 500, "stretch"), false);
  assert.equal(isUpscale(1000, 500, 2000, 500, "stretch"), true);
  assert.equal(isUpscale(4000, 3000, 1080, 1080, "cover"), false);
  assert.equal(isUpscale(800, 600, 1080, 1080, "cover"), true);
  assert.equal(isUpscale(800, 600, 1080, 1080, "contain"), true);
  assert.deepEqual(orientTarget(3000, 4000, 1920, 1080), { w: 1080, h: 1920 });
  assert.deepEqual(orientTarget(4000, 3000, 1920, 1080), { w: 1920, h: 1080 });
  assert.deepEqual(orientTarget(3000, 3000, 1920, 1080), { w: 1920, h: 1080 });
});

test("effective DPI of a placed photo", () => {
  assert.equal(effectiveDpi(1200, 1800, 101.6, 152.4), 300);
  assert.equal(effectiveDpi(600, 900, 101.6, 152.4), 150);
});

test("ratio parsing", () => {
  near(parseRatio("16:9") ?? 0, 16 / 9);
  near(parseRatio("4x5") ?? 0, 0.8);
  near(parseRatio("1.5/1") ?? 0, 1.5);
  assert.equal(parseRatio("abc"), null);
  assert.equal(parseRatio("0:3"), null);
});

test("clampRect keeps the box inside the image with minimum 1x1", () => {
  const b = { w: 1000, h: 800 };
  assert.deepEqual(clampRect({ x: -50, y: 900, w: 200, h: 100 }, b), { x: 0, y: 700, w: 200, h: 100 });
  assert.deepEqual(clampRect({ x: 10, y: 10, w: 0, h: 0 }, b), { x: 10, y: 10, w: 1, h: 1 });
  assert.deepEqual(clampRect({ x: 0, y: 0, w: 5000, h: 5000 }, b), { x: 0, y: 0, w: 1000, h: 800 });
  assert.deepEqual(moveRect({ x: 900, y: 0, w: 100, h: 100 }, 500, -50, b), { x: 900, y: 0, w: 100, h: 100 });
  const l = largestRatioRect(b, 1);
  assert.deepEqual(l, { x: 100, y: 0, w: 800, h: 800 });
});

test("handle drag enforces the ratio and the image bounds", () => {
  const b = { w: 1000, h: 800 };
  const r = { x: 100, y: 100, w: 200, h: 100 };
  assert.deepEqual(resizeRect(r, "se", 50, 0, b, 2), { x: 100, y: 100, w: 250, h: 125 });
  assert.deepEqual(resizeRect(r, "e", 5000, 0, b, 2), { x: 100, y: 0, w: 600, h: 300 });
  assert.deepEqual(resizeRect(r, "e", 5000, 0, b, null), { x: 100, y: 100, w: 900, h: 100 });
  assert.deepEqual(resizeRect(r, "se", -500, -500, b, null), { x: 100, y: 100, w: 1, h: 1 });
  const nw = resizeRect(r, "nw", -50, -50, b, 2);
  assert.equal(nw.x + nw.w, 300);
  assert.equal(nw.y + nw.h, 200);
  near(nw.w / nw.h, 2, 0.02);
  const n = resizeRect(r, "n", 0, -60, b, 2);
  near(n.w / n.h, 2, 0.02);
});

test("applyRatio keeps the centre", () => {
  const b = { w: 1000, h: 800 };
  const r = applyRatio({ x: 100, y: 100, w: 400, h: 400 }, 2, b);
  near(r.w / r.h, 2, 0.02);
  near(r.x + r.w / 2, 300, 1);
  near(r.y + r.h / 2, 300, 1);
});

test("rounded rectangle radius is limited to half the short side", () => {
  assert.equal(clampRadius(1000, 200, 100), 50);
  assert.equal(clampRadius(-5, 200, 100), 0);
});

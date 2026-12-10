import { test } from "node:test";
import assert from "node:assert/strict";
import { fitHead, frameToSource, headHeightMm, initialView, minCoverScale, panView, sourceToFrame, zoomView } from "./idPhotoView.ts";
import { ID_SPECS, crownTopFraction } from "./idPhotoSpecs.ts";
import { adjustBrightnessContrast, applyBackground, backgroundMask, borderColor, borderSpread, hexToRgb, sideLightDifference } from "./bgReplace.ts";

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);
const uk = ID_SPECS.find((s) => s.id === "uk") as (typeof ID_SPECS)[number];

test("frame and source coordinates round-trip, with rotation", () => {
  const v = { cx: 300, cy: 200, s: 0.7, rot: 12 };
  const p = { x: 123, y: 456 };
  const back = frameToSource(v, 413, 531, sourceToFrame(v, 413, 531, p));
  near(back.x, p.x);
  near(back.y, p.y);
  const centre = sourceToFrame(v, 413, 531, { x: v.cx, y: v.cy });
  near(centre.x, 206.5);
  near(centre.y, 265.5);
});

test("panning keeps the grabbed point under the pointer", () => {
  const v = { cx: 500, cy: 400, s: 0.5, rot: 20 };
  const p = { x: 520, y: 380 };
  const before = sourceToFrame(v, 413, 531, p);
  const after = sourceToFrame(panView(v, 30, -15), 413, 531, p);
  near(after.x, before.x + 30);
  near(after.y, before.y - 15);
});

test("zoom is limited and the initial view covers the frame", () => {
  const v = initialView(4000, 3000, 413, 531);
  near(v.s, 531 / 3000);
  assert.equal(zoomView(v, 100, 0.1, 2).s, 2);
  assert.equal(zoomView(v, 0.0001, 0.1, 2).s, 0.1);
  near(minCoverScale(1000, 1000, 100, 100, 0), 0.1);
  assert.ok(minCoverScale(1000, 1000, 100, 100, 45) > minCoverScale(1000, 1000, 100, 100, 0));
});

test("fitting the head puts it in the middle of the allowed range, centred", () => {
  const outW = 413;
  const outH = 531;
  const v = initialView(3000, 4000, outW, outH);
  const crownSrc = { x: 1500, y: 900 };
  const chinSrc = { x: 1520, y: 2100 };
  const crownF = sourceToFrame(v, outW, outH, crownSrc);
  const chinF = sourceToFrame(v, outW, outH, chinSrc);
  const fit = fitHead(v, uk, crownF, chinF, outW, outH);
  assert.ok(fit);
  near(headHeightMm(fit, uk, outW, outH, crownSrc, chinSrc), (uk.headMinMm + uk.headMaxMm) / 2, 0.01);
  const c = sourceToFrame(fit, outW, outH, crownSrc);
  near(c.y, crownTopFraction(uk) * outH, 0.01);
  near((sourceToFrame(fit, outW, outH, crownSrc).x + sourceToFrame(fit, outW, outH, chinSrc).x) / 2, outW / 2, 0.01);
  assert.equal(fitHead(v, uk, crownF, crownF, outW, outH), null);
});

function picture(w: number, h: number, wall: [number, number, number], person: [number, number, number]): Uint8ClampedArray {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = x >= 30 && x < 70 && y >= 20 && y < 100;
      const c = inside ? person : wall;
      d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
    }
  }
  return d;
}

test("background mask separates a plain wall from the person", () => {
  const d = picture(100, 120, [200, 200, 205], [90, 60, 50]);
  const ref = borderColor(d, 100, 120);
  near(ref[0], 200, 0.5);
  const mask = backgroundMask(d, 100, 120, 10);
  assert.equal(mask[0], 1);
  assert.equal(mask[60 * 100 + 50], 0);
  applyBackground(d, mask, hexToRgb("#ffffff"));
  assert.deepEqual([...d.slice(0, 4)], [255, 255, 255, 255]);
  assert.deepEqual([...d.slice((60 * 100 + 50) * 4, (60 * 100 + 50) * 4 + 3)], [90, 60, 50]);
});

test("pixels enclosed by the person are not treated as background", () => {
  const d = picture(100, 120, [200, 200, 200], [20, 20, 20]);
  for (let y = 50; y < 60; y++) for (let x = 45; x < 55; x++) d.set([200, 200, 200, 255], (y * 100 + x) * 4);
  const mask = backgroundMask(d, 100, 120, 10);
  assert.equal(mask[55 * 100 + 50], 0);
});

test("feathering softens the mask edge and tolerance 0 keeps only exact matches", () => {
  const d = picture(100, 120, [200, 200, 200], [20, 20, 20]);
  const hard = backgroundMask(d, 100, 120, 10, 0);
  const soft = backgroundMask(d, 100, 120, 10, 3);
  assert.ok(soft[60 * 100 + 28] > 0 && soft[60 * 100 + 28] < 1);
  assert.ok(hard[60 * 100 + 28] === 1);
  assert.equal(backgroundMask(d, 100, 120, 0)[0], 1);
});

test("measurements: plain borders, side light and brightness", () => {
  const plain = picture(100, 120, [230, 230, 230], [90, 60, 50]);
  near(borderSpread(plain, 100, 120), 0, 0.01);
  const noisy = picture(100, 120, [230, 230, 230], [90, 60, 50]);
  for (let x = 0; x < 100; x += 2) noisy.set([20, 20, 20, 255], x * 4);
  assert.ok(borderSpread(noisy, 100, 120) > 10);
  assert.ok(sideLightDifference(plain, 100, 120) < 80);
  const lit = new Uint8ClampedArray(100 * 100 * 4).fill(255);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 50; x++) lit.set([30, 30, 30, 255], (y * 100 + x) * 4);
  assert.ok(sideLightDifference(lit, 100, 100) > 150);
  const px = new Uint8ClampedArray([100, 100, 100, 255]);
  adjustBrightnessContrast(px, 50, 0);
  assert.ok(px[0] > 100);
  const same = new Uint8ClampedArray([100, 100, 100, 255]);
  adjustBrightnessContrast(same, 0, 0);
  assert.equal(same[0], 100);
});

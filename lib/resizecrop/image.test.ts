import { test } from "node:test";
import assert from "node:assert/strict";
import { inscribedRect, inscribedRectKeepRatio, levelAngle, estimateTilt, rotatedBounds, straightenAngle, wrapAngle, centeredCrop } from "./rotate.ts";
import { bestWindow, edgeEnergy, smartCropRect, trimBounds } from "./smartcrop.ts";
import { resizeRGBA, unsharp } from "./resample.ts";

const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("angles wrap and clamp", () => {
  assert.equal(wrapAngle(370), 10);
  assert.equal(wrapAngle(-190), 170);
  assert.equal(wrapAngle(180), 180);
  assert.equal(wrapAngle(-180), 180);
  assert.equal(wrapAngle(NaN), 0);
  assert.equal(straightenAngle(370), 10);
  assert.equal(straightenAngle(60), 45);
  assert.equal(straightenAngle(-12.34), -12.3);
});

test("rotated bounds and inscribed rectangle", () => {
  assert.deepEqual(rotatedBounds(100, 50, 90), { w: 50, h: 100 });
  assert.deepEqual(rotatedBounds(100, 100, 45), { w: 142, h: 142 });
  assert.deepEqual(inscribedRect(100, 100, 0), { w: 100, h: 100 });
  const sq = inscribedRect(100, 100, 45);
  near(sq.w, 70.71);
  near(sq.h, 70.71);
  assert.deepEqual(inscribedRect(200, 100, 90), { w: 100, h: 200 });
  const r = inscribedRect(200, 100, 10);
  near(r.w, 191.1, 0.2);
  near(r.h, 67.84, 0.2);
  const k = inscribedRectKeepRatio(100, 100, 45);
  near(k.w, 70.71);
  const c = centeredCrop({ w: 142, h: 142 }, { w: 70.7, h: 70.7 });
  assert.deepEqual(c, { x: 36, y: 36, w: 70, h: 70 });
});

test("level angle from a drawn horizon line", () => {
  assert.equal(levelAngle(0, 0, 100, 10), -5.7);
  assert.equal(levelAngle(100, 10, 0, 0), -5.7);
  assert.equal(levelAngle(0, 10, 100, 0), 5.7);
  assert.equal(levelAngle(5, 5, 5, 5), 0);
});

test("tilt estimate finds the angle of a synthetic line", () => {
  const w = 120;
  const h = 120;
  const gray = new Uint8ClampedArray(w * h).fill(255);
  const slope = Math.tan((5 * Math.PI) / 180);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.abs(y - (60 + (x - 60) * slope)) * Math.cos((5 * Math.PI) / 180);
    gray[y * w + x] = Math.min(1, Math.max(0, (d - 3) / 4)) * 255;
  }
  const a = estimateTilt(gray, w, h);
  assert.ok(a !== null && Math.abs(a + 5) < 1, `got ${a}`);
  assert.equal(estimateTilt(new Uint8ClampedArray(w * h).fill(128), w, h), null);
});

test("trim finds the content box", () => {
  const w = 10;
  const h = 10;
  const px = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 5; y < 7; y++) for (let x = 4; x < 7; x++) px.set([0, 0, 0, 255], (y * w + x) * 4);
  assert.deepEqual(trimBounds(px, w, h, 10), { x: 4, y: 5, w: 3, h: 2 });
  assert.equal(trimBounds(new Uint8ClampedArray(w * h * 4).fill(255), w, h, 10), null);
  const alpha = new Uint8ClampedArray(w * h * 4);
  alpha.set([10, 20, 30, 255], (2 * w + 3) * 4);
  assert.deepEqual(trimBounds(alpha, w, h, 5), { x: 3, y: 2, w: 1, h: 1 });
});

test("smart crop picks the high-energy region", () => {
  const w = 20;
  const h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4).fill(128);
  for (let y = 0; y < h; y++) for (let x = 12; x < 18; x++) rgba.set(x % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255], (y * w + x) * 4);
  const win = smartCropRect(rgba, w, h, 200, 100, 1);
  assert.equal(win.w, 100);
  assert.equal(win.h, 100);
  assert.ok(win.x >= 80 && win.x <= 100, `x=${win.x}`);
  const energy = new Float32Array(w * h);
  energy[5 * w + 2] = 100;
  const b = bestWindow(energy, w, h, 5, 5);
  assert.ok(b.x <= 2 && b.x + 5 > 2);
  assert.equal(edgeEnergy(new Uint8ClampedArray(9), 3, 3)[4], 0);
});

test("resampling keeps flat colour and alpha, and nearest replicates", () => {
  const flat = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < 16; i++) flat.set([200, 100, 50, 255], i * 4);
  const out = resizeRGBA(flat, 4, 4, 2, 2, "lanczos");
  assert.deepEqual([...out.slice(0, 4)], [200, 100, 50, 255]);
  const up = resizeRGBA(flat, 4, 4, 9, 7, "bilinear");
  assert.equal(up.length, 9 * 7 * 4);
  assert.deepEqual([...up.slice(0, 4)], [200, 100, 50, 255]);
  const two = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
  const n = resizeRGBA(two, 2, 1, 4, 1, "nearest");
  assert.deepEqual([...n], [255, 0, 0, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255]);
});

test("downscaling a checkerboard averages to mid grey", () => {
  const n = 8;
  const px = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.set(x % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255], (y * n + x) * 4);
  const out = resizeRGBA(px, n, n, 4, 4, "bilinear");
  for (const [x, y] of [[1, 1], [2, 2], [1, 2]]) near(out[(y * 4 + x) * 4], 127.5, 3);
});

test("transparent pixels do not bleed colour", () => {
  const px = new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 0]); // opaque red, fully transparent blue
  const out = resizeRGBA(px, 2, 1, 1, 1, "bilinear");
  assert.equal(out[0], 255);
  assert.equal(out[2], 0);
  assert.ok(out[3] > 100 && out[3] < 160);
});

test("unsharp mask leaves flat areas alone and amount 0 is a no-op", () => {
  const flat = new Uint8ClampedArray(5 * 5 * 4).fill(100);
  assert.deepEqual([...unsharp(flat, 5, 5, 80)], [...flat]);
  assert.equal(unsharp(flat, 5, 5, 0), flat);
});

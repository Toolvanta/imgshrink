import { test } from "node:test";
import assert from "node:assert/strict";
import { RESIZE_DEFAULTS, paramsToSettings, planResize, printSize, settingsToParams, type ResizeSettings } from "./resizePlan.ts";

const base = (o: Partial<ResizeSettings>): ResizeSettings => ({ ...RESIZE_DEFAULTS, ...o });

test("exact size with locked aspect follows the typed side", () => {
  const p = planResize(base({ w: 500, lockAspect: true, driver: "w" }), 4000, 3000);
  assert.deepEqual([p.w, p.h, p.fit, p.upscale], [500, 375, "stretch", false]);
  const q = planResize(base({ h: 600, lockAspect: true, driver: "h" }), 4000, 3000);
  assert.deepEqual([q.w, q.h], [800, 600]);
});

test("unlocked exact size uses the fit mode and swaps for portrait sources", () => {
  const p = planResize(base({ w: 1920, h: 1080, lockAspect: false, fit: "contain" }), 3000, 4000);
  assert.deepEqual([p.w, p.h, p.fit], [1080, 1920, "contain"]);
  const keep = planResize(base({ w: 1920, h: 1080, lockAspect: false, swapPortrait: false }), 3000, 4000);
  assert.deepEqual([keep.w, keep.h], [1920, 1080]);
});

test("print units convert through DPI", () => {
  const p = planResize(base({ w: 10, h: 15, unit: "cm", dpi: 300, lockAspect: false, swapPortrait: false }), 6000, 4000);
  assert.deepEqual([p.w, p.h], [1181, 1772]);
  assert.equal(printSize(1181, 1772, "cm", 300), "10.0 × 15.0 cm at 300 DPI");
  assert.equal(printSize(600, 600, "in", 300), "2.00 × 2.00 in at 300 DPI");
  const bad = planResize(base({ w: 10, h: 15, unit: "cm", dpi: 0 }), 6000, 4000);
  assert.equal(bad.dpi, 300); // empty or zero DPI falls back to the unit default
});

test("percentage, longest side and fit-inside-box", () => {
  assert.deepEqual(pick(planResize(base({ mode: "percent", percent: 50 }), 1001, 333)), [501, 167]);
  assert.equal(planResize(base({ mode: "percent", percent: 5 }), 100, 100).ok, false);
  assert.deepEqual(pick(planResize(base({ mode: "longest", longest: 1000 }), 4000, 3000)), [1000, 750]);
  assert.deepEqual(pick(planResize(base({ mode: "box", w: 800, h: 800 }), 4000, 3000)), [800, 600]);
});

function pick(p: { w: number; h: number }): number[] {
  return [p.w, p.h];
}

test("validation: blank, zero, decimals and limits", () => {
  assert.equal(planResize(base({ w: "", lockAspect: true }), 100, 100).ok, false);
  assert.equal(planResize(base({ w: 0, h: 0, lockAspect: false }), 100, 100).ok, false);
  assert.deepEqual(pick(planResize(base({ w: 100.6, h: 50.4, lockAspect: false }), 100, 100)), [101, 50]);
  assert.match(planResize(base({ w: 20000, h: 100, lockAspect: false }), 100, 100).error ?? "", /16,384/);
  assert.match(planResize(base({ w: 12000, h: 12000, lockAspect: false }), 100, 100).error ?? "", /megapixels/);
  assert.equal(planResize(base({}), 0, 0).ok, false);
});

test("upscale flag", () => {
  assert.equal(planResize(base({ w: 4000, lockAspect: true }), 1000, 1000).upscale, true);
  assert.equal(planResize(base({ w: 400, lockAspect: true }), 1000, 1000).upscale, false);
});

test("share link round-trips and ignores bad values", () => {
  const s = base({ w: 800, h: 600, unit: "cm", lockAspect: false, fit: "contain", quality: 0.8 });
  const params = settingsToParams(s);
  assert.deepEqual(paramsToSettings(params), s);
  const evil = new URLSearchParams("mode=hack&w=abc&quality=9&bgColor=red&lockAspect=maybe&unit=in");
  const r = paramsToSettings(evil);
  assert.equal(r.mode, RESIZE_DEFAULTS.mode);
  assert.equal(r.w, RESIZE_DEFAULTS.w);
  assert.equal(r.quality, RESIZE_DEFAULTS.quality);
  assert.equal(r.bgColor, RESIZE_DEFAULTS.bgColor);
  assert.equal(r.lockAspect, true);
  assert.equal(r.unit, "in");
});

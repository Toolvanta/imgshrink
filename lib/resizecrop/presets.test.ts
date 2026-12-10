import { test } from "node:test";
import assert from "node:assert/strict";
import { SOCIAL_PRESETS, SIZES_UPDATED, presetFileName, safeZoneRect, slugify, validateCustomPreset } from "./socialSizes.ts";
import { CUSTOM_SPEC_ID, ID_SPECS, complianceChecks, crownTopFraction, customSpec, headSizeMm, solveHead, specPixels, specProblems } from "./idPhotoSpecs.ts";
import { PAPERS, PHOTO_SIZES, capacityPerPage, centerPlacements, fitsPage, packUniform, paperSize, pdfPageSize, shelfPack, wastePercent } from "./print.ts";

const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test("social preset table is valid and dated", () => {
  assert.equal(SIZES_UPDATED, "2026-12");
  const ids = new Set(SOCIAL_PRESETS.map((p) => p.id));
  assert.equal(ids.size, SOCIAL_PRESETS.length);
  for (const p of SOCIAL_PRESETS) {
    assert.ok(p.w > 0 && p.h > 0, p.id);
    if (p.safe) assert.ok(p.safe.x >= 0 && p.safe.y >= 0 && p.safe.x + p.safe.w <= 1 + 1e-9 && p.safe.y + p.safe.h <= 1 + 1e-9, p.id);
  }
  const get = (id: string) => SOCIAL_PRESETS.find((p) => p.id === id);
  assert.deepEqual([get("instagram-post")?.w, get("instagram-post")?.h], [1080, 1350]);
  assert.deepEqual([get("youtube-thumbnail")?.w, get("youtube-thumbnail")?.h], [1280, 720]);
});

test("file names use a slug and the preset id", () => {
  assert.equal(slugify("Café Photo!"), "cafe-photo");
  assert.equal(slugify("***"), "image");
  assert.equal(presetFileName("My Photo.PNG", "instagram-post", "jpg"), "my-photo-instagram-post.jpg");
  assert.equal(presetFileName("noext", "tiktok", "png"), "noext-tiktok.png");
});

test("safe zone scales with the output size", () => {
  const yt = SOCIAL_PRESETS.find((p) => p.id === "youtube-banner");
  assert.ok(yt);
  const full = safeZoneRect(yt, 2560, 1440);
  assert.equal(full?.w, 1546);
  assert.equal(full?.h, 423);
  assert.equal(full?.x, 507);
  assert.equal(safeZoneRect(yt, 1280, 720)?.w, 773);
  assert.equal(safeZoneRect(SOCIAL_PRESETS[0], 100, 100), null);
});

test("custom preset validation", () => {
  assert.equal(validateCustomPreset("Banner", 800, 200), null);
  assert.ok(validateCustomPreset("", 800, 200));
  assert.ok(validateCustomPreset("x", 10, 200));
  assert.ok(validateCustomPreset("x", 800.5, 200));
});

test("ID photo specs are valid and convert to pixels", () => {
  const ids = new Set(ID_SPECS.map((s) => s.id));
  assert.equal(ids.size, ID_SPECS.length);
  for (const s of ID_SPECS) {
    assert.deepEqual(specProblems(s), [], s.id);
    assert.match(s.source, /^https:\/\//);
  }
  const us = ID_SPECS.find((s) => s.id === "us");
  const uk = ID_SPECS.find((s) => s.id === "uk");
  assert.ok(us && uk);
  assert.deepEqual(specPixels(us, 300), { w: 600, h: 600 });
  assert.deepEqual(specPixels(uk, 300), { w: 413, h: 531 });
  assert.equal(us.digitalPx?.w, 600);
  assert.equal(customSpec(40, 50).id, CUSTOM_SPEC_ID);
  assert.deepEqual(specProblems(customSpec(40, 50)), []);
});

test("head solver scales the head to the middle of the range", () => {
  const uk = ID_SPECS.find((s) => s.id === "uk");
  assert.ok(uk);
  const sol = solveHead(uk, 400, 1000, 800, 413, 531);
  assert.ok(sol);
  near(sol.scale, 371.7 / 600, 0.001);
  near(headSizeMm(uk, 400, 1000, sol.source), 31.5, 0.05);
  near((400 - sol.source.y) * sol.scale, crownTopFraction(uk) * 531, 0.5);
  near(sol.source.x + sol.source.w / 2, 800, 0.001);
  assert.equal(solveHead(uk, 500, 400, 0, 413, 531), null);
});

test("compliance checks flag head size and resolution", () => {
  const uk = ID_SPECS.find((s) => s.id === "uk");
  assert.ok(uk);
  const ok = complianceChecks(uk, { headMm: 31.5, rollDeg: 1, sourceLongSide: 2000, requiredPx: 531 });
  assert.ok(ok.every((c) => c.status === "pass"));
  const bad = complianceChecks(uk, { headMm: 20, rollDeg: 5, sourceLongSide: 300, requiredPx: 531 });
  assert.equal(bad.filter((c) => c.status === "warn").length, 3);
});

test("print tables are consistent", () => {
  assert.equal(new Set(PAPERS.map((p) => p.id)).size, PAPERS.length);
  assert.equal(new Set(PHOTO_SIZES.map((p) => p.id)).size, PHOTO_SIZES.length);
  assert.deepEqual(paperSize(PAPERS[0], true), { w: 297, h: 210 });
  assert.deepEqual(paperSize(PAPERS[0], false), { w: 210, h: 297 });
  const pt = pdfPageSize({ w: 210, h: 297 });
  near(pt.w, 595.28, 0.01);
  near(pt.h, 841.89, 0.01);
});

test("packing counts match known layouts", () => {
  const letter = { w: 215.9, h: 279.4 };
  const wallet = { w: 63.5, h: 88.9 };
  assert.equal(capacityPerPage(wallet, letter, 6.35, 0), 9);
  assert.equal(capacityPerPage({ w: 101.6, h: 152.4 }, { w: 210, h: 297 }, 5, 0), 2);
  // 35x45 passport photos on A4: turned photos fit 4 x 7 = 28 (upright would be 25)
  assert.equal(capacityPerPage({ w: 35, h: 45 }, { w: 210, h: 297 }, 10, 2), 28);
  const res = packUniform(30, { w: 35, h: 45 }, { w: 210, h: 297 }, 10, 2);
  assert.equal(res.pages.length, 2);
  assert.equal(res.pages[0].length, 28);
  assert.equal(res.pages[1].length, 2);
});

test("placements stay inside margins and never overlap", () => {
  const page = { w: 210, h: 297 };
  const res = packUniform(12, { w: 50.8, h: 50.8 }, page, 10, 3);
  const all = res.pages[0];
  for (const p of all) {
    assert.ok(p.x >= 10 - 1e-6 && p.y >= 10 - 1e-6 && p.x + p.w <= 200 + 1e-6 && p.y + p.h <= 287 + 1e-6);
  }
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const overlap = a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
      assert.equal(overlap, false);
    }
  }
});

test("mixed sizes, multiple pages, rejection and waste", () => {
  const letter = { w: 215.9, h: 279.4 };
  const items = [
    { id: "big", w: 127, h: 177.8 },
    { id: "w1", w: 63.5, h: 88.9 },
    { id: "w2", w: 63.5, h: 88.9 },
  ];
  const res = shelfPack(items, letter, 6.35, 2, true);
  assert.equal(res.pages.length, 1);
  assert.equal(res.pages[0].length, 3);
  assert.equal(res.rejected.length, 0);
  assert.ok(wastePercent(res.pages, letter, 6.35) < 60);
  const big = shelfPack([{ id: "x", w: 152.4, h: 203.2 }], { w: 101.6, h: 152.4 }, 0, 0, true);
  assert.deepEqual(big.rejected, ["x"]);
  assert.equal(fitsPage({ w: 152.4, h: 203.2 }, { w: 101.6, h: 152.4 }, 0), false);
  const one = shelfPack([{ id: "a", w: 101.6, h: 152.4 }], { w: 101.6, h: 152.4 }, 0, 0);
  assert.equal(wastePercent(one.pages, { w: 101.6, h: 152.4 }, 0), 0);
  const c = centerPlacements([{ id: "a", x: 0, y: 0, w: 50, h: 50, rotated: false }], { w: 100, h: 100 }, 0);
  assert.deepEqual([c[0].x, c[0].y], [25, 25]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { fitWithin, parseSize, searchQuality } from "./sizing.ts";

test("fitWithin shrinks to the tighter side and never enlarges", () => {
  assert.deepEqual(fitWithin(4000, 3000, 1000), { width: 1000, height: 750 });
  assert.deepEqual(fitWithin(4000, 3000, 2000, 500), { width: 667, height: 500 });
  assert.deepEqual(fitWithin(800, 600, 1000, 1000), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
});

test("searchQuality finds the best quality under the target", async () => {
  const size = async (q: number) => Math.round(q * 1000); // fake encoder: size grows with quality
  const q = await searchQuality(size, 500);
  assert.ok(q !== null && q <= 0.5 && q > 0.45, `got ${q}`);
  assert.equal(await searchQuality(size, 10_000), 0.95);
  assert.equal(await searchQuality(size, 10), null);
});

test("parseSize", () => {
  assert.equal(parseSize("200"), 200 * 1024);
  assert.equal(parseSize("200 KB"), 200 * 1024);
  assert.equal(parseSize("1.5mb"), 1.5 * 1024 * 1024);
  assert.equal(parseSize("500b"), 500);
  assert.equal(parseSize("abc"), null);
  assert.equal(parseSize("0"), null);
});

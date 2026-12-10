import { test } from "node:test";
import assert from "node:assert/strict";
import { dHash, groupSimilar, hamming } from "./dhash.ts";

const gradient = Array.from({ length: 72 }, (_, i) => 255 - (i % 9) * 20); // every pixel brighter than its right neighbour
const flat = Array.from({ length: 72 }, () => 128);

test("dHash bits follow left > right brightness", () => {
  assert.equal(dHash(gradient), "ffffffffffffffff");
  assert.equal(dHash(flat), "0000000000000000");
  assert.throws(() => dHash([1, 2, 3]));
});

test("hamming counts differing bits", () => {
  assert.equal(hamming("ff", "ff"), 0);
  assert.equal(hamming("0f", "00"), 4);
  assert.equal(hamming("ffffffffffffffff", "0000000000000000"), 64);
});

test("groupSimilar joins near matches transitively and drops singles", () => {
  const hashes = ["0000000000000000", "0000000000000001", "0000000000000003", "ffffffffffffffff"];
  assert.deepEqual(groupSimilar(hashes, 0), []);
  assert.deepEqual(groupSimilar(hashes, 1), [[0, 1, 2]]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_OPS, describeOps, isIdentity, mod4, opsToEdits, orientationAfter, splitAngle } from "./rotateOps.ts";

test("lossless orientation follows the edits", () => {
  assert.equal(orientationAfter(1, { ...NO_OPS, quarter: 1 }), 6);
  assert.equal(orientationAfter(1, { ...NO_OPS, quarter: 3 }), 8);
  assert.equal(orientationAfter(1, { ...NO_OPS, quarter: 2 }), 3);
  assert.equal(orientationAfter(1, { ...NO_OPS, flipH: true }), 2);
  assert.equal(orientationAfter(1, { ...NO_OPS, flipV: true }), 4);
  assert.equal(orientationAfter(1, { quarter: 1, flipH: true, flipV: false }), 5);
  assert.equal(orientationAfter(6, { ...NO_OPS, quarter: 3 }), 1);
  assert.equal(orientationAfter(6, { ...NO_OPS, quarter: 4 }), 6);
  assert.equal(orientationAfter(99, NO_OPS), 1);
});

test("quarter turns wrap and map to edits", () => {
  assert.equal(mod4(-1), 3);
  assert.equal(mod4(5), 1);
  assert.deepEqual(opsToEdits({ quarter: -1, flipH: true, flipV: true }), ["ccw", "flipH", "flipV"]);
  assert.deepEqual(opsToEdits(NO_OPS), []);
  assert.ok(isIdentity({ quarter: 4, flipH: false, flipV: false }));
  assert.ok(!isIdentity(NO_OPS, 1.5));
});

test("typed angles wrap into quarter turns plus a small angle", () => {
  assert.deepEqual(splitAngle(370), { quarter: 0, angle: 10 });
  assert.deepEqual(splitAngle(100), { quarter: 1, angle: 10 });
  assert.deepEqual(splitAngle(-200), { quarter: 2, angle: -20 });
  assert.deepEqual(splitAngle(45), { quarter: 1 - 1, angle: 45 });
  assert.deepEqual(splitAngle(Number.NaN), { quarter: 0, angle: 0 });
  assert.deepEqual(splitAngle(-90), { quarter: 3, angle: 0 });
});

test("describing the edits", () => {
  assert.equal(describeOps(NO_OPS, 0), "orientation fixed");
  assert.equal(describeOps({ quarter: 1, flipH: true, flipV: false }, -2.5), "90° right, flipped horizontally, -2.5°");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { renameAll } from "./rename.ts";

const date = new Date(2026, 10, 5);

test("numbers, padding and original name", () => {
  const out = renameAll(["IMG 001.JPG", "photo.png"], {
    pattern: "holiday-{n:3}-{name}",
    start: 1,
    lowercase: false,
    spaces: null,
    date,
  });
  assert.deepEqual(out, ["holiday-001-IMG 001.JPG", "holiday-002-photo.png"]);
});

test("lowercase, spaces and date", () => {
  const out = renameAll(["My Photo.JPG"], { pattern: "{date} {name}", start: 1, lowercase: true, spaces: "-", date });
  assert.deepEqual(out, ["2026-11-05-my-photo.jpg"]);
});

test("illegal characters and empty names are made safe", () => {
  const out = renameAll(["a.png", "noext"], { pattern: 'x:y/{n}"', start: 7, lowercase: false, spaces: null, date });
  assert.deepEqual(out, ["x_y_7_.png", "x_y_8_"]);
  assert.deepEqual(renameAll(["a.png"], { pattern: " ", start: 1, lowercase: false, spaces: null, date }), ["file.png"]);
});

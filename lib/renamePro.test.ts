import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { previewRenameBatch, sortRenameIndices } from "./renamePro.ts";

describe("renamePro", () => {
  it("applies find/replace, padding, EXIF date, case transform, and conflict detection", () => {
    const items = [
      { name: "IMG 001.JPG", lastModified: Date.UTC(2025, 0, 1), size: 100, exifDate: new Date(2026, 3, 5) },
      { name: "IMG 002.JPG", lastModified: Date.UTC(2025, 0, 2), size: 200, exifDate: new Date(2026, 3, 5) },
    ];
    const res = previewRenameBatch(items, {
      pattern: "{date}-{name}-{n}",
      start: 1,
      padWidth: 3,
      find: "IMG ",
      replace: "shot ",
      useRegex: false,
      caseMode: "lower",
      spaceChar: "-",
    });
    assert.equal(res.regexError, null);
    assert.deepEqual(res.conflicts, []);
    assert.deepEqual(res.outputs, ["2026-04-05-shot-001-001.jpg", "2026-04-05-shot-002-002.jpg"]);
  });

  it("flags duplicate output collisions and regex errors", () => {
    const items = [
      { name: "a.png", lastModified: 1, size: 10 },
      { name: "b.png", lastModified: 2, size: 20 },
    ];
    const dup = previewRenameBatch(items, {
      pattern: "same",
      start: 1,
      padWidth: 1,
      find: "",
      replace: "",
      useRegex: false,
      caseMode: "keep",
      spaceChar: null,
    });
    assert.deepEqual(dup.conflicts, ["same.png"]);

    const badRe = previewRenameBatch(items, {
      pattern: "{name}",
      start: 1,
      padWidth: 1,
      find: "[unclosed",
      replace: "x",
      useRegex: true,
      caseMode: "keep",
      spaceChar: null,
    });
    assert.ok(badRe.regexError);
  });

  it("sorts by EXIF date falling back to file modified timestamp", () => {
    const items = [
      { name: "late.jpg", lastModified: 100, size: 10, exifDate: new Date(2026, 5, 1) },
      { name: "early.jpg", lastModified: 999, size: 10, exifDate: new Date(2024, 1, 1) },
    ];
    assert.deepEqual(sortRenameIndices(items, "exif-asc"), [1, 0]);
  });
});

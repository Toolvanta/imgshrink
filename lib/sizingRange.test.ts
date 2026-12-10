import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { searchTargetRange } from "./sizingRange.ts";

describe("sizingRange", () => {
  it("finds quality inside min..max byte bounds at scale 1", async () => {
    const res = await searchTargetRange(
      async (q, scale) => {
        const bytes = Math.round(scale * scale * q * 100_000);
        return new Blob([new Uint8Array(bytes)]);
      },
      50_000,
      20_000,
    );
    assert.equal(res.status, "hit");
    assert.equal(res.scale, 1);
    assert.ok(res.blob.size >= 20_000 && res.blob.size <= 50_000);
  });

  it("downscales cleanly when scale 1 minimum quality still exceeds maxBytes", async () => {
    const res = await searchTargetRange(
      async (q, scale) => {
        const bytes = Math.round(scale * scale * (100_000 + q * 200_000));
        return new Blob([new Uint8Array(bytes)]);
      },
      30_000,
      0,
    );
    assert.equal(res.status, "hit");
    assert.ok(res.scale < 1);
    assert.ok(res.blob.size <= 30_000);
  });

  it("reports below-min cleanly when even q=0.98 is lighter than floor", async () => {
    const res = await searchTargetRange(
      async (q) => new Blob([new Uint8Array(Math.round(5_000 * q))]),
      50_000,
      20_000,
    );
    assert.equal(res.status, "below-min");
  });
});

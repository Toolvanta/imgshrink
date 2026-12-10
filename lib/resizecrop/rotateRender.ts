// Browser-only: draws an image with quarter turns, mirroring and a free angle (straighten).

import { context2d, makeCanvas } from "./browser.ts";
import { inscribedRect, inscribedRectKeepRatio, rotatedBounds } from "./rotate.ts";
import { mod4, type Ops } from "./rotateOps.ts";

type Source = CanvasImageSource & { width: number; height: number };

export type StraightenFill = "crop" | "expand";

export type TransformOptions = {
  ops: Ops;
  /** Free rotation in degrees, clockwise positive. */
  angle: number;
  /** crop: largest inscribed rectangle (no empty corners). expand: grow the canvas. */
  fill: StraightenFill;
  keepRatio: boolean;
  /** Colour for expanded corners; null leaves them transparent. */
  bg: string | null;
};

/** Output size of a transform without drawing it (used for limits and labels). */
export function transformSize(w: number, h: number, o: Pick<TransformOptions, "ops" | "angle" | "fill" | "keepRatio">): { w: number; h: number } {
  const swap = mod4(o.ops.quarter) % 2 === 1;
  const bw = swap ? h : w;
  const bh = swap ? w : h;
  if (!o.angle) return { w: bw, h: bh };
  if (o.fill === "expand") return rotatedBounds(bw, bh, o.angle);
  const r = o.keepRatio ? inscribedRectKeepRatio(bw, bh, o.angle) : inscribedRect(bw, bh, o.angle);
  // Two pixels of margin stop the anti-aliased edge of the picture showing at the border.
  return { w: Math.max(1, Math.floor(r.w) - 2), h: Math.max(1, Math.floor(r.h) - 2) };
}

export function renderTransform(source: Source, o: TransformOptions): HTMLCanvasElement {
  const sw = source.width;
  const sh = source.height;
  const q = mod4(o.ops.quarter);
  const out = transformSize(sw, sh, o);
  const canvas = makeCanvas(out.w, out.h);
  const ctx = context2d(canvas);
  if (o.angle && o.fill === "expand" && o.bg) {
    ctx.fillStyle = o.bg;
    ctx.fillRect(0, 0, out.w, out.h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Order of calls = order the maths is applied backwards: the point is turned, mirrored, then rotated by the free angle.
  ctx.translate(out.w / 2, out.h / 2);
  ctx.rotate((o.angle * Math.PI) / 180);
  ctx.scale(o.ops.flipH ? -1 : 1, o.ops.flipV ? -1 : 1);
  ctx.rotate((q * Math.PI) / 2);
  ctx.drawImage(source, -sw / 2, -sh / 2);
  return canvas;
}

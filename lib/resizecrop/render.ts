// Browser-only: draws an image into a target size with a fit mode (stretch, cover, contain). Shared by several tools.

import { containDestRect, coverSourceRect, type Anchor, anchorPoint, type Rect } from "./geometry.ts";
import { context2d, drawBlurredFill, makeCanvas, resizeRegion, type ResizeOptions } from "./browser.ts";
import type { BgMode, FitMode } from "./resizePlan.ts";

export type Source = CanvasImageSource & { width: number; height: number };

export type FitOptions = ResizeOptions & {
  fit: FitMode;
  /** Focal point (0..1) for cover. */
  focus?: { x: number; y: number };
  zoom?: number;
  anchor?: Anchor;
  bg: BgMode;
  bgColor: string;
};

/** Draws `source` into a new w x h canvas using the fit mode. */
export async function renderFit(source: Source, w: number, h: number, o: FitOptions): Promise<HTMLCanvasElement> {
  const sw = source.width;
  const sh = source.height;
  if (o.fit === "stretch") return resizeRegion(source, { x: 0, y: 0, w: sw, h: sh }, w, h, o);
  if (o.fit === "cover") {
    const focus = o.focus ?? anchorPoint(o.anchor ?? "mc");
    return resizeRegion(source, coverSourceRect(sw, sh, w, h, focus, o.zoom ?? 1), w, h, o);
  }
  // contain: scale the whole image to fit, then place it on the background.
  const d = containDestRect(sw, sh, w, h);
  const dw = Math.max(1, Math.min(w, Math.round(d.w)));
  const dh = Math.max(1, Math.min(h, Math.round(d.h)));
  const inner = await resizeRegion(source, { x: 0, y: 0, w: sw, h: sh }, dw, dh, o);
  const out = makeCanvas(w, h);
  const ctx = context2d(out);
  if (o.bg === "color") {
    ctx.fillStyle = o.bgColor;
    ctx.fillRect(0, 0, w, h);
  } else if (o.bg === "blur") {
    const cover: Rect = coverSourceRect(sw, sh, w, h);
    drawBlurredFill(ctx, source, w, h, cover);
  }
  ctx.drawImage(inner, Math.round((w - dw) / 2), Math.round((h - dh) / 2));
  return out;
}

/** Returns a copy of the canvas painted over a solid colour (JPEG cannot store transparency). */
export function flatten(canvas: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = makeCanvas(canvas.width, canvas.height);
  const ctx = context2d(out);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  return out;
}

/** Ensures a canvas is not too large before drawing (memory guard with a clear message). */
export function guardMemory(w: number, h: number): void {
  if (w * h > 100_000_000) throw new Error("This output is larger than 100 megapixels. Choose a smaller size.");
}

// Browser-only: renders a crop (rectangle, ellipse or rounded corners) at a chosen output size.

import { context2d, makeCanvas, resizeRegion, type OutputType } from "./browser.ts";
import type { Rect } from "./geometry.ts";
import type { Method } from "./resample.ts";

export type CropShape = "rect" | "circle" | "rounded";

export type CropRenderOptions = {
  outW: number;
  outH: number;
  shape: CropShape;
  /** Corner radius in source pixels (rounded shape). */
  radius: number;
  method?: Method;
  signal?: AbortSignal;
};

/** Adds a rounded-rectangle path (works in every browser, unlike ctx.roundRect). */
export function roundedPath(ctx: CanvasRenderingContext2D, w: number, h: number, r: number): void {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(k, 0);
  ctx.arcTo(w, 0, w, h, k);
  ctx.arcTo(w, h, 0, h, k);
  ctx.arcTo(0, h, 0, 0, k);
  ctx.arcTo(0, 0, w, 0, k);
  ctx.closePath();
}

/** Output type to use: shapes with transparent corners need an alpha format when the person chose "same". */
export function cropOutputType(chosen: "same" | OutputType, original: OutputType, shape: CropShape): OutputType {
  if (chosen !== "same") return chosen;
  return shape === "rect" ? original : "image/png";
}

export async function renderCrop(source: CanvasImageSource & { width: number; height: number }, rect: Rect, o: CropRenderOptions): Promise<HTMLCanvasElement> {
  let canvas: HTMLCanvasElement;
  if (o.outW === rect.w && o.outH === rect.h) {
    canvas = makeCanvas(o.outW, o.outH);
    context2d(canvas).drawImage(source, rect.x, rect.y, rect.w, rect.h, 0, 0, o.outW, o.outH);
  } else {
    canvas = await resizeRegion(source, rect, o.outW, o.outH, { method: o.method ?? "lanczos", sharpen: 0, signal: o.signal });
  }
  if (o.shape === "rect") return canvas;
  const ctx = context2d(canvas);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "#000";
  if (o.shape === "circle") {
    ctx.beginPath();
    ctx.ellipse(o.outW / 2, o.outH / 2, o.outW / 2, o.outH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    roundedPath(ctx, o.outW, o.outH, o.radius * (o.outW / rect.w));
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  return canvas;
}

// Cropper maths: ratio presets, default boxes, relative crops, output size. No DOM.

import { clampRect, largestRatioRect, parseRatio, roundDim, type Rect, type Size } from "./geometry.ts";

export type RatioPreset = { id: string; label: string; ratio: number | null };

export const RATIO_PRESETS: RatioPreset[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "3:4", label: "3:4", ratio: 3 / 4 },
  { id: "2:3", label: "2:3", ratio: 2 / 3 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "a", label: "A-series (1:√2)", ratio: 1 / Math.SQRT2 },
  { id: "custom", label: "Custom", ratio: null },
];

/** Ratio (width / height) for a preset id; `custom` is text such as "5:4"; `flip` turns portrait into landscape and back. */
export function resolveRatio(id: string, custom: string, flip: boolean): number | null {
  let r: number | null;
  if (id === "custom") r = parseRatio(custom);
  else r = RATIO_PRESETS.find((p) => p.id === id)?.ratio ?? null;
  if (r === null) return null;
  return flip ? 1 / r : r;
}

/** Starting crop box: the largest centred box with the ratio, or the whole image when free. */
export function defaultCrop(bounds: Size, ratio: number | null): Rect {
  return ratio ? largestRatioRect(bounds, ratio) : { x: 0, y: 0, w: bounds.w, h: bounds.h };
}

/** A crop as fractions of the image, so it can be reused on images of other sizes. */
export function toFraction(r: Rect, bounds: Size): Rect {
  return { x: r.x / bounds.w, y: r.y / bounds.h, w: r.w / bounds.w, h: r.h / bounds.h };
}

export function fromFraction(f: Rect, bounds: Size): Rect {
  return clampRect({ x: f.x * bounds.w, y: f.y * bounds.h, w: f.w * bounds.w, h: f.h * bounds.h }, bounds);
}

/**
 * Output size for a crop. With both sides empty the crop keeps its own pixels (original resolution).
 * With one side given the other follows the crop's ratio. With both given the crop is scaled to exactly that.
 */
export function outputSize(rect: Size, outW: number | "", outH: number | ""): Size {
  const w = outW === "" || !(outW >= 1) ? null : roundDim(outW);
  const h = outH === "" || !(outH >= 1) ? null : roundDim(outH);
  if (w && h) return { w, h };
  if (w) return { w, h: roundDim((w * rect.h) / rect.w) };
  if (h) return { w: roundDim((h * rect.w) / rect.h), h };
  return { w: Math.round(rect.w), h: Math.round(rect.h) };
}

/** Fits a typed value for one side of the crop box, keeping the ratio when there is one. Returns the new rect. */
export function withSide(rect: Rect, side: "w" | "h", value: number, bounds: Size, ratio: number | null): Rect {
  const v = Math.max(1, Math.round(value));
  if (!ratio) return clampRect({ ...rect, [side]: v }, bounds);
  const w = side === "w" ? v : v * ratio;
  const maxW = Math.min(bounds.w, bounds.h * ratio);
  const cw = Math.min(w, maxW);
  const ch = cw / ratio;
  return clampRect({ x: rect.x, y: rect.y, w: cw, h: ch }, bounds);
}

/** File name for a cropped image: "photo.jpg" -> "photo-cropped.png". */
export function croppedName(fileName: string, ext: string, suffix = "cropped"): string {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${base}-${suffix}.${ext}`;
}

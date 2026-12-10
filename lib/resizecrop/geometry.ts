// Pure geometry helpers: units, sizes, fit modes, crop boxes. No DOM.

export type Unit = "px" | "cm" | "mm" | "in";
export type Rect = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

export const MAX_SIDE = 16384;
export const MAX_PIXELS = 100_000_000;
const MM_PER_IN = 25.4;
const EPS = 1e-9;

export const UNIT_LABEL: Record<Unit, string> = { px: "px", cm: "cm", mm: "mm", in: "in" };

/** Sensible default DPI for a unit: screen pixels 72, print units 300. */
export function defaultDpi(unit: Unit): number {
  return unit === "px" ? 72 : 300;
}

export function unitToPx(value: number, unit: Unit, dpi: number): number {
  switch (unit) {
    case "px":
      return value;
    case "in":
      return value * dpi;
    case "cm":
      return (value / 2.54) * dpi;
    case "mm":
      return (value / MM_PER_IN) * dpi;
  }
}

export function pxToUnit(px: number, unit: Unit, dpi: number): number {
  switch (unit) {
    case "px":
      return px;
    case "in":
      return px / dpi;
    case "cm":
      return (px / dpi) * 2.54;
    case "mm":
      return (px / dpi) * MM_PER_IN;
  }
}

export function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / MM_PER_IN) * dpi);
}

export function pxToMm(px: number, dpi: number): number {
  return (px / dpi) * MM_PER_IN;
}

export function mmToPt(mm: number): number {
  return (mm * 72) / MM_PER_IN;
}

/** Rounds a pixel dimension to a whole number of at least 1. */
export function roundDim(n: number): number {
  return Math.max(1, Math.round(n));
}

/** Rounds to a given number of decimals (for display of cm/mm/in values). */
export function roundTo(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Returns an error message when the output size is not allowed, else null. */
export function checkOutputSize(w: number, h: number): string | null {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) return "Enter a width and height of at least 1 pixel.";
  if (w > MAX_SIDE || h > MAX_SIDE) return `Each side can be at most ${MAX_SIDE.toLocaleString("en-US")} px.`;
  if (w * h > MAX_PIXELS) return "That is more than 100 megapixels, which most browsers cannot handle. Choose a smaller size.";
  return null;
}

/** Keeps the aspect ratio: given a changed side, returns the other side. */
export function linkedSide(changed: "w" | "h", value: number, srcW: number, srcH: number): number {
  if (!(srcW > 0 && srcH > 0)) return value;
  return changed === "w" ? roundDim((value * srcH) / srcW) : roundDim((value * srcW) / srcH);
}

export function percentSize(srcW: number, srcH: number, percent: number): Size {
  const p = clamp(percent, 1, 10000) / 100;
  return { w: roundDim(srcW * p), h: roundDim(srcH * p) };
}

/** Scales so the longest side equals `side`, keeping the ratio. */
export function longestSideSize(srcW: number, srcH: number, side: number): Size {
  const k = side / Math.max(srcW, srcH);
  return { w: roundDim(srcW * k), h: roundDim(srcH * k) };
}

/** Largest size that fits inside a box with the same ratio as the source (may upscale). */
export function fitInsideBox(srcW: number, srcH: number, boxW: number, boxH: number): Size {
  const k = Math.min(boxW / srcW, boxH / srcH);
  return { w: roundDim(srcW * k), h: roundDim(srcH * k) };
}

export type Anchor = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";
export const ANCHORS: Anchor[] = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];

/** Anchor to a focal point in 0..1 coordinates. */
export function anchorPoint(anchor: Anchor): { x: number; y: number } {
  const x = anchor === "tl" || anchor === "ml" || anchor === "bl" ? 0 : anchor === "tr" || anchor === "mr" || anchor === "br" ? 1 : 0.5;
  const y = anchor === "tl" || anchor === "tc" || anchor === "tr" ? 0 : anchor === "bl" || anchor === "bc" || anchor === "br" ? 1 : 0.5;
  return { x, y };
}

/**
 * Source rectangle to draw so the destination is completely filled ("cover").
 * `focus` is a 0..1 point of the source to keep in view; `zoom` >= 1 zooms in further.
 */
export function coverSourceRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  focus: { x: number; y: number } = { x: 0.5, y: 0.5 },
  zoom = 1,
): Rect {
  const z = Math.max(1, zoom);
  const scale = Math.max(dstW / srcW, dstH / srcH) * z;
  const w = Math.min(srcW, dstW / scale);
  const h = Math.min(srcH, dstH / scale);
  const x = clamp(focus.x * srcW - w / 2, 0, srcW - w);
  const y = clamp(focus.y * srcH - h / 2, 0, srcH - h);
  return { x, y, w, h };
}

/** Destination rectangle for the source scaled to fit entirely inside the box ("contain"). */
export function containDestRect(srcW: number, srcH: number, dstW: number, dstH: number): Rect {
  const k = Math.min(dstW / srcW, dstH / srcH);
  const w = srcW * k;
  const h = srcH * k;
  return { x: (dstW - w) / 2, y: (dstH - h) / 2, w, h };
}

/** True when the output is larger than the source in either direction (will look soft). */
export function isUpscale(srcW: number, srcH: number, dstW: number, dstH: number, fit: "stretch" | "cover" | "contain"): boolean {
  if (fit === "cover") {
    const r = coverSourceRect(srcW, srcH, dstW, dstH);
    return dstW > r.w + EPS || dstH > r.h + EPS;
  }
  if (fit === "contain") {
    const r = containDestRect(srcW, srcH, dstW, dstH);
    return r.w > srcW + EPS || r.h > srcH + EPS;
  }
  return dstW > srcW || dstH > srcH;
}

/** Swaps width and height for portrait sources when the target is landscape (and vice versa). */
export function orientTarget(srcW: number, srcH: number, dstW: number, dstH: number): Size {
  const srcPortrait = srcH > srcW;
  const dstPortrait = dstH > dstW;
  if (srcW === srcH || dstW === dstH || srcPortrait === dstPortrait) return { w: dstW, h: dstH };
  return { w: dstH, h: dstW };
}

/** Effective print resolution of an image placed at a physical size. */
export function effectiveDpi(pxW: number, pxH: number, widthMm: number, heightMm: number): number {
  const dx = pxW / (widthMm / MM_PER_IN);
  const dy = pxH / (heightMm / MM_PER_IN);
  return Math.round(Math.min(dx, dy));
}

// ---------------------------------------------------------------- crop boxes

export function parseRatio(text: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*[:/xX×]\s*(\d+(?:\.\d+)?)\s*$/.exec(text);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a > 0 && b > 0 ? a / b : null;
}

/** Clamps a rect into the image, with a minimum size of `min` px. Values are whole pixels. */
export function clampRect(r: Rect, bounds: Size, min = 1): Rect {
  const w = clamp(Math.round(r.w), Math.min(min, bounds.w), bounds.w);
  const h = clamp(Math.round(r.h), Math.min(min, bounds.h), bounds.h);
  const x = clamp(Math.round(r.x), 0, bounds.w - w);
  const y = clamp(Math.round(r.y), 0, bounds.h - h);
  return { x, y, w, h };
}

/** Largest centred rectangle with the given width/height ratio that fits the bounds. */
export function largestRatioRect(bounds: Size, ratio: number): Rect {
  let w = bounds.w;
  let h = w / ratio;
  if (h > bounds.h) {
    h = bounds.h;
    w = h * ratio;
  }
  return clampRect({ x: (bounds.w - w) / 2, y: (bounds.h - h) / 2, w, h }, bounds);
}

export function moveRect(r: Rect, dx: number, dy: number, bounds: Size): Rect {
  return { ...r, x: clamp(Math.round(r.x + dx), 0, bounds.w - r.w), y: clamp(Math.round(r.y + dy), 0, bounds.h - r.h) };
}

export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

/** Resizes a crop box by dragging a handle, optionally enforcing a width/height ratio. */
export function resizeRect(r: Rect, handle: Handle, dx: number, dy: number, bounds: Size, ratio: number | null = null, min = 1): Rect {
  const hasW = handle.includes("w");
  const hasE = handle.includes("e");
  const hasN = handle.includes("n");
  const hasS = handle.includes("s");
  let l = r.x;
  let t = r.y;
  let rt = r.x + r.w;
  let b = r.y + r.h;
  if (hasW) l += dx;
  if (hasE) rt += dx;
  if (hasN) t += dy;
  if (hasS) b += dy;

  if (!ratio) {
    if (hasW) l = clamp(l, 0, rt - min);
    if (hasE) rt = clamp(rt, l + min, bounds.w);
    if (hasN) t = clamp(t, 0, b - min);
    if (hasS) b = clamp(b, t + min, bounds.h);
    return clampRect({ x: l, y: t, w: rt - l, h: b - t }, bounds, min);
  }

  const minW = Math.max(min, min * ratio);
  const horizontal = hasW || hasE;
  const vertical = hasN || hasS;
  let w: number;
  let h: number;
  let x: number;
  let y: number;
  if (horizontal && vertical) {
    const fx = hasW ? r.x + r.w : r.x;
    const fy = hasN ? r.y + r.h : r.y;
    const roomX = hasW ? fx : bounds.w - fx;
    const roomY = hasN ? fy : bounds.h - fy;
    const maxW = Math.min(roomX, roomY * ratio);
    const rawW = Math.max(rt - l, (b - t) * ratio);
    w = clamp(rawW, Math.min(minW, maxW), maxW);
    h = w / ratio;
    x = hasW ? fx - w : fx;
    y = hasN ? fy - h : fy;
  } else if (horizontal) {
    const fx = hasW ? r.x + r.w : r.x;
    const cy = r.y + r.h / 2;
    const roomX = hasW ? fx : bounds.w - fx;
    const maxW = Math.min(roomX, 2 * Math.min(cy, bounds.h - cy) * ratio);
    w = clamp(rt - l, Math.min(minW, maxW), maxW);
    h = w / ratio;
    x = hasW ? fx - w : fx;
    y = cy - h / 2;
  } else {
    const fy = hasN ? r.y + r.h : r.y;
    const cx = r.x + r.w / 2;
    const roomY = hasN ? fy : bounds.h - fy;
    const maxH = Math.min(roomY, (2 * Math.min(cx, bounds.w - cx)) / ratio);
    h = clamp(b - t, Math.min(minW / ratio, maxH), maxH);
    w = h * ratio;
    y = hasN ? fy - h : fy;
    x = cx - w / 2;
  }
  return clampRect({ x, y, w, h }, bounds, min);
}

/** Re-fits a rect to a new ratio, keeping its centre and as much area as possible. */
export function applyRatio(r: Rect, ratio: number, bounds: Size): Rect {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  let w = Math.sqrt(r.w * r.h * ratio);
  let h = w / ratio;
  const maxW = Math.min(2 * Math.min(cx, bounds.w - cx), 2 * Math.min(cy, bounds.h - cy) * ratio);
  if (w > maxW) {
    w = maxW;
    h = w / ratio;
  }
  return clampRect({ x: cx - w / 2, y: cy - h / 2, w, h }, bounds);
}

/** Crops a rounded-rectangle radius into a valid range for the given rect size. */
export function clampRadius(radius: number, w: number, h: number): number {
  return clamp(Math.round(radius), 0, Math.floor(Math.min(w, h) / 2));
}

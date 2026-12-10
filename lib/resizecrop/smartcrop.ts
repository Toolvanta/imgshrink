// Content-aware cropping helpers on raw pixel data: border trimming and an edge-energy "smart crop". No DOM.

import type { Rect } from "./geometry.ts";

/**
 * Finds the bounding box of the content, trimming transparent borders (when the image has alpha)
 * or borders of the same colour as the top-left pixel. `tolerance` is 0..100 (percent colour distance).
 * Returns null when everything would be trimmed.
 */
export function trimBounds(data: Uint8ClampedArray | Uint8Array, w: number, h: number, tolerance: number): Rect | null {
  const tol = Math.max(0, tolerance) * 4.41; // 0..100 -> 0..441 (max RGB distance)
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) {
      hasAlpha = true;
      break;
    }
  }
  const r0 = data[0];
  const g0 = data[1];
  const b0 = data[2];
  const isBackground = (i: number): boolean => {
    if (hasAlpha) return data[i + 3] <= Math.round((tolerance / 100) * 255);
    return Math.hypot(data[i] - r0, data[i + 1] - g0, data[i + 2] - b0) <= tol;
  };
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isBackground((y * w + x) * 4)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Per-pixel edge energy (gradient magnitude) of a grayscale image. */
export function edgeEnergy(gray: Uint8ClampedArray | Uint8Array, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      out[i] = Math.hypot(gray[i + 1] - gray[i - 1], gray[i + w] - gray[i - w]);
    }
  }
  return out;
}

/**
 * Picks the crop window of size cw x ch with the highest total edge energy
 * (a cheap saliency estimate). Works on a downscaled map; returns the window in map coordinates.
 */
export function bestWindow(energy: Float32Array, w: number, h: number, cw: number, ch: number): Rect {
  const cropW = Math.min(w, Math.max(1, Math.round(cw)));
  const cropH = Math.min(h, Math.max(1, Math.round(ch)));
  const sat = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += energy[y * w + x];
      sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row;
    }
  }
  const sum = (x: number, y: number) =>
    sat[(y + cropH) * (w + 1) + x + cropW] - sat[y * (w + 1) + x + cropW] - sat[(y + cropH) * (w + 1) + x] + sat[y * (w + 1) + x];
  let best = -1;
  let bx = (w - cropW) >> 1;
  let by = (h - cropH) >> 1;
  const cx = (w - cropW) / 2;
  const cy = (h - cropH) / 2;
  let bestDist = Infinity;
  for (let y = 0; y <= h - cropH; y++) {
    for (let x = 0; x <= w - cropW; x++) {
      const s = sum(x, y);
      const dist = Math.hypot(x - cx, y - cy);
      // Prefer higher energy; break ties toward the centre.
      if (s > best + 1e-9 || (Math.abs(s - best) <= 1e-9 && dist < bestDist)) {
        best = s;
        bx = x;
        by = y;
        bestDist = dist;
      }
    }
  }
  return { x: bx, y: by, w: cropW, h: cropH };
}

/** Converts RGBA data to a grayscale map. */
export function toGray(data: Uint8ClampedArray | Uint8Array, w: number, h: number): Uint8ClampedArray {
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) g[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
  return g;
}

/** Smart-crop window in source pixels for a target ratio, using a map downscaled by `mapScale`. */
export function smartCropRect(
  data: Uint8ClampedArray | Uint8Array,
  mapW: number,
  mapH: number,
  srcW: number,
  srcH: number,
  ratio: number,
): Rect {
  let cw = mapW;
  let ch = cw / ratio;
  if (ch > mapH) {
    ch = mapH;
    cw = ch * ratio;
  }
  const win = bestWindow(edgeEnergy(toGray(data, mapW, mapH), mapW, mapH), mapW, mapH, cw, ch);
  const sx = srcW / mapW;
  const sy = srcH / mapH;
  return {
    x: Math.round(win.x * sx),
    y: Math.round(win.y * sy),
    w: Math.min(srcW, Math.round(win.w * sx)),
    h: Math.min(srcH, Math.round(win.h * sy)),
  };
}

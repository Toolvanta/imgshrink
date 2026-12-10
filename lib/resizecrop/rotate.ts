// Rotation maths: angle wrapping, rotated bounds, inscribed rectangle, tilt estimation. No DOM.

import type { Rect, Size } from "./geometry.ts";

/** Wraps any angle into (-180, 180], e.g. 370 -> 10, -190 -> 170. */
export function wrapAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}

/** Clamps the free-rotate angle to the straighten range after wrapping. Rounds to 0.1 degree. */
export function straightenAngle(deg: number, limit = 45): number {
  const a = Math.min(limit, Math.max(-limit, wrapAngle(deg)));
  return Math.round(a * 10) / 10;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Bounding box of a w x h rectangle rotated by `deg` (canvas needed to hold the whole rotated image). */
export function rotatedBounds(w: number, h: number, deg: number): Size {
  const t = rad(deg);
  const s = Math.abs(Math.sin(t));
  const c = Math.abs(Math.cos(t));
  return { w: Math.max(1, Math.ceil(w * c + h * s - 1e-6)), h: Math.max(1, Math.ceil(w * s + h * c - 1e-6)) };
}

/**
 * Largest axis-aligned rectangle (any aspect) that fits entirely inside a w x h rectangle
 * rotated by `deg`. Returned size is in the same units as w and h.
 */
export function inscribedRect(w: number, h: number, deg: number): Size {
  const t = rad(wrapAngle(deg));
  const sinA = Math.abs(Math.sin(t));
  const cosA = Math.abs(Math.cos(t));
  if (sinA < 1e-12) return { w, h };
  if (cosA < 1e-12) return { w: h, h: w };
  const widthIsLonger = w >= h;
  const long = widthIsLonger ? w : h;
  const short = widthIsLonger ? h : w;
  if (short <= 2 * sinA * cosA * long || Math.abs(sinA - cosA) < 1e-10) {
    const x = 0.5 * short;
    return widthIsLonger ? { w: x / sinA, h: x / cosA } : { w: x / cosA, h: x / sinA };
  }
  const cos2a = cosA * cosA - sinA * sinA;
  return { w: (w * cosA - h * sinA) / cos2a, h: (h * cosA - w * sinA) / cos2a };
}

/** Largest inscribed rectangle that keeps the original aspect ratio. */
export function inscribedRectKeepRatio(w: number, h: number, deg: number): Size {
  const t = rad(wrapAngle(deg));
  const s = Math.abs(Math.sin(t));
  const c = Math.abs(Math.cos(t));
  // Scale k such that the rotated (k*w x k*h) rect still fits in w x h: k*(w*c + h*s) <= w and k*(w*s + h*c) <= h.
  const k = Math.min(w / (w * c + h * s), h / (w * s + h * c));
  return { w: w * k, h: h * k };
}

/** Whole-pixel centred crop rect inside a rotated canvas of the given size. */
export function centeredCrop(canvas: Size, target: Size): Rect {
  const w = Math.max(1, Math.min(canvas.w, Math.floor(target.w)));
  const h = Math.max(1, Math.min(canvas.h, Math.floor(target.h)));
  return { x: Math.floor((canvas.w - w) / 2), y: Math.floor((canvas.h - h) / 2), w, h };
}

/** Angle in degrees (-45..45 wrapped to straighten range) needed to make the line (x1,y1)->(x2,y2) level. */
export function levelAngle(x1: number, y1: number, x2: number, y2: number): number {
  if (x1 === x2 && y1 === y2) return 0;
  let deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  // A line can be dragged either way: fold into -90..90 and pick whichever is nearest to horizontal or vertical.
  if (deg > 90) deg -= 180;
  if (deg < -90) deg += 180;
  if (deg > 45) deg -= 90;
  if (deg < -45) deg += 90;
  return Math.round(-deg * 10) / 10;
}

/**
 * Estimates how far a picture is tilted from level, from a grayscale image, using gradient
 * orientation voting (strong edges vote for their direction). Returns degrees to rotate
 * clockwise to straighten, within +/-15, or null when no dominant direction exists.
 */
export function estimateTilt(gray: Uint8ClampedArray | Uint8Array, w: number, h: number): number | null {
  const bins = new Float64Array(61); // -15..+15 in 0.5 degree steps
  let total = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = gray[i + 1] - gray[i - 1];
      const gy = gray[i + w] - gray[i - w];
      const mag = Math.hypot(gx, gy);
      if (mag < 24) continue;
      // Edge direction is perpendicular to the gradient; fold to -45..45 around horizontal or vertical.
      let deg = (Math.atan2(gy, gx) * 180) / Math.PI;
      deg = ((deg % 90) + 90) % 90;
      if (deg > 45) deg -= 90; // now -45..45, 0 = axis-aligned edge
      if (Math.abs(deg) > 15) continue;
      bins[Math.round((deg + 15) * 2)] += mag;
      total += mag;
    }
  }
  if (total === 0) return null;
  let best = 0;
  for (let i = 1; i < bins.length; i++) if (bins[i] > bins[best]) best = i;
  // Smooth over neighbours for sub-bin accuracy.
  let wsum = 0;
  let asum = 0;
  for (let i = Math.max(0, best - 2); i <= Math.min(bins.length - 1, best + 2); i++) {
    wsum += bins[i];
    asum += bins[i] * ((i / 2) - 15);
  }
  const angle = asum / wsum;
  const strength = wsum / total;
  if (strength < 0.25) return null;
  // A gradient tilted by +d means the edges are tilted by +d the same way; rotating by -d levels them.
  return Math.round(-angle * 10) / 10;
}

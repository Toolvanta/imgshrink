// How a source photo is placed inside the ID photo frame: centre, scale, rotation. No DOM.

import { crownTopFraction, type IdPhotoSpec } from "./idPhotoSpecs.ts";

export type Pt = { x: number; y: number };
/** `cx, cy`: the source point shown at the frame centre. `s`: output pixels per source pixel. `rot`: degrees, clockwise. */
export type View = { cx: number; cy: number; s: number; rot: number };

const rad = (d: number) => (d * Math.PI) / 180;
const turn = (x: number, y: number, deg: number): Pt => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return { x: x * c - y * s, y: x * s + y * c };
};

/** The photo covering the frame, centred, unrotated. */
export function initialView(srcW: number, srcH: number, outW: number, outH: number): View {
  return { cx: srcW / 2, cy: srcH / 2, s: Math.max(outW / srcW, outH / srcH), rot: 0 };
}

export function sourceToFrame(v: View, outW: number, outH: number, p: Pt): Pt {
  const r = turn((p.x - v.cx) * v.s, (p.y - v.cy) * v.s, v.rot);
  return { x: r.x + outW / 2, y: r.y + outH / 2 };
}

export function frameToSource(v: View, outW: number, outH: number, f: Pt): Pt {
  const r = turn(f.x - outW / 2, f.y - outH / 2, -v.rot);
  return { x: v.cx + r.x / v.s, y: v.cy + r.y / v.s };
}

/** Drags the picture by (dx, dy) output pixels, as if the pointer holds it. */
export function panView(v: View, dx: number, dy: number): View {
  const r = turn(dx, dy, -v.rot);
  return { ...v, cx: v.cx - r.x / v.s, cy: v.cy - r.y / v.s };
}

/** Zooms about the frame centre. `s` stays within [minS, maxS]. */
export function zoomView(v: View, factor: number, minS: number, maxS: number): View {
  return { ...v, s: Math.min(maxS, Math.max(minS, v.s * factor)) };
}

/** Smallest scale that keeps the whole frame covered by the photo (for the current rotation). */
export function minCoverScale(srcW: number, srcH: number, outW: number, outH: number, rot: number): number {
  const t = Math.abs(rad(rot));
  const c = Math.cos(t);
  const s = Math.sin(t);
  // The frame, expressed in the photo's own axes, has this bounding size.
  const needW = outW * c + outH * s;
  const needH = outW * s + outH * c;
  return Math.max(needW / srcW, needH / srcH);
}

/**
 * Re-frames the photo so the head marked by two frame points (crown, chin) has the height the spec wants,
 * sits centred, and the crown lands at the recommended distance from the top.
 */
export function fitHead(v: View, spec: IdPhotoSpec, crownF: Pt, chinF: Pt, outW: number, outH: number): View | null {
  const a = frameToSource(v, outW, outH, crownF);
  const b = frameToSource(v, outW, outH, chinF);
  const cur = sourceToFrame(v, outW, outH, b).y - sourceToFrame(v, outW, outH, a).y;
  if (!(Math.abs(cur) > 1e-6)) return null;
  const headMm = (spec.headMinMm + spec.headMaxMm) / 2;
  const headPx = (headMm / spec.heightMm) * outH;
  const s = (v.s * headPx) / Math.abs(cur);
  const crownPx = crownTopFraction(spec) * outH;
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const off = turn(0, crownPx + headPx / 2 - outH / 2, -v.rot);
  return { cx: m.x - off.x / s, cy: m.y - off.y / s, s, rot: v.rot };
}

/** Head height in mm from two marked source points under the current view. */
export function headHeightMm(v: View, spec: IdPhotoSpec, outW: number, outH: number, crown: Pt, chin: Pt): number {
  const a = sourceToFrame(v, outW, outH, crown);
  const b = sourceToFrame(v, outW, outH, chin);
  return (Math.abs(b.y - a.y) / outH) * spec.heightMm;
}

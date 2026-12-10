// Rotate / flip operations shared by pixel and lossless (EXIF tag) rotation. No DOM.

import { applyEdit, type Edit } from "./exif.ts";
import { straightenAngle, wrapAngle } from "./rotate.ts";

/** Edits applied to the picture as displayed: turn clockwise by `quarter` x 90 degrees, then mirror. */
export type Ops = { quarter: number; flipH: boolean; flipV: boolean };

export const NO_OPS: Ops = { quarter: 0, flipH: false, flipV: false };

export const mod4 = (n: number) => ((Math.round(n) % 4) + 4) % 4;

/** True when the ops change nothing. */
export function isIdentity(o: Ops, angle = 0): boolean {
  return mod4(o.quarter) === 0 && !o.flipH && !o.flipV && angle === 0;
}

export function opsToEdits(o: Ops): Edit[] {
  const q = mod4(o.quarter);
  const edits: Edit[] = q === 1 ? ["cw"] : q === 2 ? ["180"] : q === 3 ? ["ccw"] : [];
  if (o.flipH) edits.push("flipH");
  if (o.flipV) edits.push("flipV");
  return edits;
}

/** EXIF orientation (1-8) a file should carry after the ops, given the orientation it carries now. */
export function orientationAfter(current: number, o: Ops): number {
  return opsToEdits(o).reduce((cur, e) => applyEdit(cur, e), current >= 1 && current <= 8 ? current : 1);
}

/**
 * Turns any typed angle into whole quarter turns plus a small angle in -45..45
 * (370 -> 10, 100 -> one quarter turn and 10, -200 -> -160 -> two quarters and 20).
 */
export function splitAngle(deg: number): { quarter: number; angle: number } {
  if (!Number.isFinite(deg)) return { quarter: 0, angle: 0 };
  const a = wrapAngle(deg);
  const q = Math.sign(a) * Math.ceil(Math.abs(a) / 90 - 0.5);
  return { quarter: mod4(q), angle: straightenAngle(a - q * 90) };
}

/** Description of the ops for a file name or a status line. */
export function describeOps(o: Ops, angle: number): string {
  const parts: string[] = [];
  const q = mod4(o.quarter);
  if (q) parts.push(q === 1 ? "90° right" : q === 2 ? "180°" : "90° left");
  if (o.flipH) parts.push("flipped horizontally");
  if (o.flipV) parts.push("flipped vertically");
  if (angle) parts.push(`${angle > 0 ? "+" : ""}${angle}°`);
  return parts.length ? parts.join(", ") : "orientation fixed";
}

// Print layout: paper and photo sizes, shelf packing, page maths. All sizes are millimetres. No DOM.

import { mmToPt, type Size } from "./geometry.ts";

export type Paper = { id: string; label: string; w: number; h: number };

export const PAPERS: Paper[] = [
  { id: "a4", label: "A4 (210 × 297 mm)", w: 210, h: 297 },
  { id: "a5", label: "A5 (148 × 210 mm)", w: 148, h: 210 },
  { id: "letter", label: "Letter (8.5 × 11 in)", w: 215.9, h: 279.4 },
  { id: "legal", label: "Legal (8.5 × 14 in)", w: 215.9, h: 355.6 },
  { id: "4x6", label: "4 × 6 in (10 × 15 cm)", w: 101.6, h: 152.4 },
  { id: "5x7", label: "5 × 7 in (13 × 18 cm)", w: 127, h: 177.8 },
];

export type PhotoSize = { id: string; label: string; w: number; h: number };

export const PHOTO_SIZES: PhotoSize[] = [
  { id: "wallet", label: "Wallet 2.5 × 3.5 in", w: 63.5, h: 88.9 },
  { id: "3.5x5", label: "3.5 × 5 in", w: 88.9, h: 127 },
  { id: "4x6", label: "4 × 6 in", w: 101.6, h: 152.4 },
  { id: "5x7", label: "5 × 7 in", w: 127, h: 177.8 },
  { id: "6x8", label: "6 × 8 in", w: 152.4, h: 203.2 },
  { id: "passport", label: "Passport 35 × 45 mm", w: 35, h: 45 },
  { id: "2x2", label: "2 × 2 in (51 × 51 mm)", w: 50.8, h: 50.8 },
  { id: "stamp", label: "Stamp 20 × 25 mm", w: 20, h: 25 },
];

export const PRINT_DPI = 300;

export function paperSize(paper: Paper, landscape: boolean): Size {
  return landscape ? { w: Math.max(paper.w, paper.h), h: Math.min(paper.w, paper.h) } : { w: Math.min(paper.w, paper.h), h: Math.max(paper.w, paper.h) };
}

export type PackItem = { id: string; w: number; h: number };
export type Placement = { id: string; x: number; y: number; w: number; h: number; rotated: boolean };
export type PackResult = { pages: Placement[][]; rejected: string[] };

const EPS = 1e-6;

/** True when an item fits the printable area of an empty page (optionally rotated). */
export function fitsPage(item: Size, page: Size, margin: number, allowRotate = true): boolean {
  const pw = page.w - 2 * margin;
  const ph = page.h - 2 * margin;
  return (item.w <= pw + EPS && item.h <= ph + EPS) || (allowRotate && item.h <= pw + EPS && item.w <= ph + EPS);
}

/** Shelf packing in the given order. Items taller than the page are rejected. */
export function shelfPack(items: PackItem[], page: Size, margin: number, gap: number, allowRotate = false): PackResult {
  const pw = page.w - 2 * margin;
  const ph = page.h - 2 * margin;
  const pages: Placement[][] = [];
  const rejected: string[] = [];
  let current: Placement[] = [];
  let x = 0;
  let y = 0;
  let shelfH = 0;

  const startPage = () => {
    if (current.length) pages.push(current);
    current = [];
    x = 0;
    y = 0;
    shelfH = 0;
  };

  for (const item of items) {
    if (!fitsPage(item, page, margin, allowRotate)) {
      rejected.push(item.id);
      continue;
    }
    const options: { w: number; h: number; rotated: boolean }[] = [{ w: item.w, h: item.h, rotated: false }];
    if (allowRotate && item.w !== item.h) options.push({ w: item.h, h: item.w, rotated: true });
    const usable = options.filter((o) => o.w <= pw + EPS && o.h <= ph + EPS);

    const tryPlace = (): boolean => {
      // 1. Same shelf.
      for (const o of usable) {
        if (x + o.w <= pw + EPS && y + o.h <= ph + EPS) {
          current.push({ id: item.id, x: margin + x, y: margin + y, w: o.w, h: o.h, rotated: o.rotated });
          x += o.w + gap;
          shelfH = Math.max(shelfH, o.h);
          return true;
        }
      }
      // 2. New shelf on the same page.
      const ny = y + shelfH + (shelfH > 0 ? gap : 0);
      for (const o of usable) {
        if (o.w <= pw + EPS && ny + o.h <= ph + EPS) {
          y = ny;
          x = 0;
          shelfH = 0;
          current.push({ id: item.id, x: margin, y: margin + y, w: o.w, h: o.h, rotated: o.rotated });
          x = o.w + gap;
          shelfH = o.h;
          return true;
        }
      }
      return false;
    };

    if (!tryPlace()) {
      startPage();
      if (!tryPlace()) rejected.push(item.id);
    }
  }
  if (current.length) pages.push(current);
  return { pages: pages.map((p) => centerPlacements(p, page, margin)), rejected };
}

/** Shifts the placed block so it is centred inside the printable area. */
export function centerPlacements(placements: Placement[], page: Size, margin: number): Placement[] {
  if (!placements.length) return placements;
  const minX = Math.min(...placements.map((p) => p.x));
  const maxX = Math.max(...placements.map((p) => p.x + p.w));
  const minY = Math.min(...placements.map((p) => p.y));
  const maxY = Math.max(...placements.map((p) => p.y + p.h));
  const dx = margin + (page.w - 2 * margin - (maxX - minX)) / 2 - minX;
  const dy = margin + (page.h - 2 * margin - (maxY - minY)) / 2 - minY;
  return placements.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
}

/** Packs `count` identical items, choosing whichever orientation (upright or turned) fits more. */
export function packUniform(count: number, item: Size, page: Size, margin: number, gap: number): PackResult {
  const make = (w: number, h: number): PackItem[] => Array.from({ length: count }, (_, i) => ({ id: String(i), w, h }));
  const a = shelfPack(make(item.w, item.h), page, margin, gap, false);
  const b = shelfPack(make(item.h, item.w), page, margin, gap, false);
  const score = (r: PackResult) => (r.rejected.length ? Infinity : r.pages.length);
  const best = score(b) < score(a) || (score(b) === score(a) && (b.pages[0]?.length ?? 0) > (a.pages[0]?.length ?? 0)) ? b : a;
  if (best === b) {
    return { ...b, pages: b.pages.map((p) => p.map((pl) => ({ ...pl, rotated: true }))) };
  }
  return a;
}

/** How many identical items fit on one page. */
export function capacityPerPage(item: Size, page: Size, margin: number, gap: number): number {
  const res = packUniform(10000, item, page, margin, gap);
  return res.pages[0]?.length ?? 0;
}

/** Percentage of the printable area (all used pages) not covered by photos. */
export function wastePercent(pages: Placement[][], page: Size, margin: number): number {
  if (!pages.length) return 0;
  const area = (page.w - 2 * margin) * (page.h - 2 * margin) * pages.length;
  const used = pages.flat().reduce((n, p) => n + p.w * p.h, 0);
  return Math.max(0, Math.round((1 - used / area) * 1000) / 10);
}

/** PDF page size in points for a mm paper size. */
export function pdfPageSize(page: Size): Size {
  return { w: mmToPt(page.w), h: mmToPt(page.h) };
}

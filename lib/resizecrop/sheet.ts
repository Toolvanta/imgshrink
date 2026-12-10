// Browser-only: draws print sheets (photos placed on paper) and turns them into JPEG and PDF files.

import { context2d, encodeCanvas, makeCanvas } from "./browser.ts";
import { coverSourceRect, mmToPx, type Size } from "./geometry.ts";
import type { Placement } from "./print.ts";

export type SheetSource = CanvasImageSource & { width: number; height: number };

export type SheetItem = {
  placement: Placement;
  source: SheetSource;
  /** Focal point (0..1) and zoom for crop-to-fill. */
  focus?: { x: number; y: number; zoom: number };
  caption?: string;
};

export type CutGuides = "none" | "lines" | "corners";

export type SheetOptions = {
  dpi: number;
  guides: CutGuides;
  /** Gap between photos in mm (limits the size of corner marks). */
  gapMm: number;
  captionPt: number;
  /** Paper colour: white, so unused paper stays unprinted. */
  paper?: string;
  /** Colour of cut guides and captions. */
  ink?: string;
};

const PAPER = "#ffffff";
const INK = "#8a8a8a";
const TEXT = "#333333";

/** Draws one page. Photos fill their slot (cover) and turned slots are drawn rotated a quarter turn. */
export function renderSheet(paperMm: Size, items: SheetItem[], o: SheetOptions): HTMLCanvasElement {
  const px = (mm: number) => mmToPx(mm, o.dpi);
  const canvas = makeCanvas(px(paperMm.w), px(paperMm.h));
  const ctx = context2d(canvas);
  ctx.fillStyle = o.paper ?? PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const ink = o.ink ?? INK;

  for (const it of items) {
    const p = it.placement;
    const x = px(p.x);
    const y = px(p.y);
    const w = px(p.w);
    const h = px(p.h);
    // A turned slot holds a photo whose own shape is the slot turned a quarter.
    const nw = p.rotated ? h : w;
    const nh = p.rotated ? w : h;
    const f = it.focus ?? { x: 0.5, y: 0.5, zoom: 1 };
    const src = coverSourceRect(it.source.width, it.source.height, nw, nh, { x: f.x, y: f.y }, f.zoom);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    if (p.rotated) ctx.rotate(Math.PI / 2);
    ctx.drawImage(it.source, src.x, src.y, src.w, src.h, -nw / 2, -nh / 2, nw, nh);
    ctx.restore();

    if (o.guides !== "none") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, Math.round(o.dpi / 254)); // about 0.1 mm
      const off = Math.ceil(ctx.lineWidth);
      if (o.guides === "lines") {
        ctx.strokeRect(x - off, y - off, w + 2 * off, h + 2 * off);
      } else {
        const len = px(Math.max(0, Math.min(3, o.gapMm - 0.5)));
        if (len > 0) {
          const corners: [number, number, number, number][] = [
            [x - off, y - off, -1, -1],
            [x + w + off, y - off, 1, -1],
            [x - off, y + h + off, -1, 1],
            [x + w + off, y + h + off, 1, 1],
          ];
          ctx.beginPath();
          for (const [cx, cy, dx, dy] of corners) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + dx * len, cy);
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy + dy * len);
          }
          ctx.stroke();
        }
      }
    }
    if (it.caption && o.captionPt > 0) {
      const size = Math.round((o.captionPt * o.dpi) / 72);
      ctx.fillStyle = TEXT;
      ctx.font = `${size}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(it.caption, x + w / 2, y + h + Math.ceil(size * 0.25), w * 1.4);
    }
  }
  return canvas;
}

const toBytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** Encodes sheets as JPEG files carrying the print resolution. */
export async function sheetsToJpegs(canvases: HTMLCanvasElement[], dpi: number, quality = 0.95): Promise<Blob[]> {
  const out: Blob[] = [];
  for (const c of canvases) out.push(await encodeCanvas(c, "image/jpeg", quality, dpi));
  return out;
}

export async function sheetsToPng(canvas: HTMLCanvasElement, dpi: number): Promise<Blob> {
  return encodeCanvas(canvas, "image/png", undefined, dpi);
}

/** One PDF whose pages are exactly the paper size. */
export async function sheetsToPdf(canvases: HTMLCanvasElement[], paperMm: Size, title: string): Promise<Blob> {
  const pages = [];
  for (const c of canvases) {
    const jpeg = await toBytes(await encodeCanvas(c, "image/jpeg", 0.95));
    pages.push({ jpeg, pxW: c.width, pxH: c.height, sizeMm: paperMm });
  }
  const { buildPdf } = await import("./pdf.ts");
  return new Blob([buildPdf(pages, title) as BlobPart], { type: "application/pdf" });
}


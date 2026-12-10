// Browser-only image pipeline: decode (EXIF-aware), resize with a worker, encode, DPI metadata. Nothing is uploaded.

import { MAX_PIXELS, type Rect } from "./geometry.ts";
import type { Method } from "./resample.ts";
import type { ResampleRequest } from "./resample.worker.ts";

export type OutputType = "image/jpeg" | "image/png" | "image/webp";
export const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const FORMAT_LABEL: Record<OutputType, string> = { "image/jpeg": "JPG", "image/png": "PNG", "image/webp": "WebP" };

export const ACCEPT = "image/*";
const DECODE_ERROR = "This browser can't open this file. Try a JPG, PNG, WebP, GIF, BMP or AVIF image.";

export type Loaded = { bitmap: ImageBitmap; width: number; height: number };

/** Decodes a file with the EXIF orientation applied, so every tool works on the picture as people see it. */
export async function loadBitmap(file: Blob): Promise<Loaded> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    try {
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        bitmap = await createImageBitmap(img);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      throw new Error(DECODE_ERROR);
    }
  }
  const { width, height } = bitmap;
  if (!width || !height) throw new Error(DECODE_ERROR);
  if (width * height > MAX_PIXELS * 2) {
    bitmap.close();
    throw new Error(`This image is ${Math.round((width * height) / 1e6)} megapixels, which is more than a browser can safely edit. Reduce it first (e.g. with another tool) and try again.`);
  }
  return { bitmap, width, height };
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function context2d(canvas: HTMLCanvasElement, opts?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", opts);
  if (!ctx) throw new Error("Your browser could not create a drawing canvas. The image may be too large for this device.");
  return ctx;
}

/** Throws when the browser cannot allocate a canvas of this size (common on phones). */
export function assertCanvasOk(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This size is too large for your device's memory. Try a smaller output size.");
  try {
    ctx.getImageData(0, 0, 1, 1);
  } catch {
    throw new Error("This size is too large for your device's memory. Try a smaller output size.");
  }
}

/** Encodes a canvas. Throws when the browser silently falls back to PNG for an unsupported type. Writes DPI metadata when given. */
export async function encodeCanvas(canvas: HTMLCanvasElement, type: OutputType, quality = 0.92, dpi?: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, type === "image/png" ? undefined : quality));
  if (!blob || blob.type !== type) throw new Error(`This browser can't save ${FORMAT_LABEL[type]} files. Try another format.`);
  if (dpi) {
    const { withDpi } = await import("./dpi.ts");
    return withDpi(blob, dpi);
  }
  return blob;
}

/** Picks an output type for "same as original": JPG, PNG and WebP stay, anything else becomes PNG-safe JPG. */
export function sameFormat(file: Blob): OutputType {
  return file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
}

export function hasAlpha(type: OutputType): boolean {
  return type !== "image/jpeg";
}

// ------------------------------------------------------------------ resampling

let worker: Worker | null = null;

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./resample.worker.ts", import.meta.url));
  } catch {
    worker = null;
  }
  return worker;
}

async function resampleRemote(req: ResampleRequest, signal?: AbortSignal): Promise<Uint8ClampedArray> {
  const w = getWorker();
  if (!w) {
    const { resizeRGBA, unsharp } = await import("./resample.ts");
    let out = resizeRGBA(new Uint8ClampedArray(req.pixels), req.sw, req.sh, req.dw, req.dh, req.method);
    if (req.sharpen > 0) out = unsharp(out, req.dw, req.dh, req.sharpen);
    return out;
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      w.terminate();
      worker = null;
      reject(new DOMException("Cancelled", "AbortError"));
    };
    if (signal?.aborted) return onAbort();
    signal?.addEventListener("abort", onAbort, { once: true });
    w.onmessage = (ev: MessageEvent<{ type: string; data?: ArrayBuffer; error?: string }>) => {
      signal?.removeEventListener("abort", onAbort);
      if (ev.data.type === "result" && ev.data.data) resolve(new Uint8ClampedArray(ev.data.data));
      else reject(new Error(ev.data.error ?? "Resize failed"));
    };
    w.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      worker = null;
      reject(new Error("The resize worker failed. Try a smaller image."));
    };
    w.postMessage(req, [req.pixels]);
  });
}

export type ResizeOptions = { method: Method; sharpen: number; signal?: AbortSignal };

/**
 * Draws the source region `src` of an image at dw x dh with the chosen resampling.
 * Large reductions are done in halving steps first (fast and still accurate), then the final step uses the chosen method.
 */
export async function resizeRegion(source: CanvasImageSource & { width: number; height: number }, src: Rect, dw: number, dh: number, opts: ResizeOptions): Promise<HTMLCanvasElement> {
  const out = makeCanvas(dw, dh);
  const ctx = context2d(out);
  if (opts.method === "bilinear" && opts.sharpen === 0) {
    drawStepped(ctx, source, src, dw, dh);
    return out;
  }
  // Reduce in canvas steps until the source is at most 3x the target, then resample the pixels precisely.
  let cur: CanvasImageSource = source;
  let region = src;
  while (region.w > dw * 3 || region.h > dh * 3) {
    const nw = Math.max(dw, Math.round(region.w / 2));
    const nh = Math.max(dh, Math.round(region.h / 2));
    const step = makeCanvas(nw, nh);
    const sctx = context2d(step);
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(cur, region.x, region.y, region.w, region.h, 0, 0, nw, nh);
    cur = step;
    region = { x: 0, y: 0, w: nw, h: nh };
  }
  const iw = Math.max(1, Math.round(region.w));
  const ih = Math.max(1, Math.round(region.h));
  const input = makeCanvas(iw, ih);
  const ictx = context2d(input, { willReadFrequently: true });
  ictx.drawImage(cur, region.x, region.y, region.w, region.h, 0, 0, iw, ih);
  const data = ictx.getImageData(0, 0, iw, ih);
  const pixels = await resampleRemote({ pixels: data.data.buffer as ArrayBuffer, sw: iw, sh: ih, dw, dh, method: opts.method, sharpen: opts.sharpen }, opts.signal);
  ctx.putImageData(new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, dw, dh), 0, 0);
  return out;
}

function drawStepped(ctx: CanvasRenderingContext2D, source: CanvasImageSource, src: Rect, dw: number, dh: number): void {
  let cur: CanvasImageSource = source;
  let region = src;
  while (region.w > dw * 2 || region.h > dh * 2) {
    const nw = Math.max(dw, Math.round(region.w / 2));
    const nh = Math.max(dh, Math.round(region.h / 2));
    const step = makeCanvas(nw, nh);
    const sctx = context2d(step);
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(cur, region.x, region.y, region.w, region.h, 0, 0, nw, nh);
    cur = step;
    region = { x: 0, y: 0, w: nw, h: nh };
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cur, region.x, region.y, region.w, region.h, 0, 0, dw, dh);
}

/** Fills a canvas with a blurred, enlarged copy of the image (cheap blur: shrink, then enlarge with smoothing). */
export function drawBlurredFill(ctx: CanvasRenderingContext2D, source: CanvasImageSource & { width: number; height: number }, w: number, h: number, cover: Rect): void {
  const k = 24;
  const small = makeCanvas(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
  const sctx = context2d(small);
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(source, cover.x, cover.y, cover.w, cover.h, 0, 0, small.width, small.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, w, h);
}

/** Pixel data of an image scaled down so its longest side is at most `maxSide` (for analysis such as tilt or smart crop). */
export function sampleImage(source: CanvasImageSource & { width: number; height: number }, maxSide: number): ImageData {
  const k = Math.min(1, maxSide / Math.max(source.width, source.height));
  const w = Math.max(1, Math.round(source.width * k));
  const h = Math.max(1, Math.round(source.height * k));
  const c = makeCanvas(w, h);
  const ctx = context2d(c, { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/** Reads a file as bytes (used for lossless JPEG edits). */
export async function fileBytes(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

export function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

/** Copies an image blob to the clipboard (converted to PNG, which is what browsers accept). */
export async function copyImageToClipboard(blob: Blob): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("Your browser does not allow copying images. Use Download instead.");
  }
  let png = blob;
  if (blob.type !== "image/png") {
    const bmp = await createImageBitmap(blob);
    const c = makeCanvas(bmp.width, bmp.height);
    context2d(c).drawImage(bmp, 0, 0);
    bmp.close();
    png = await encodeCanvas(c, "image/png");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
}

/**
 * Encodes at the given quality and, for lossy formats, lowers it step by step until the file fits `maxBytes`.
 * `fits` is false when even the lowest quality is too large (or the format is PNG).
 */
export async function encodeUnder(canvas: HTMLCanvasElement, type: OutputType, quality: number, maxBytes: number | undefined): Promise<{ blob: Blob; quality: number; fits: boolean }> {
  let q = quality;
  let blob = await encodeCanvas(canvas, type, q);
  if (!maxBytes || type === "image/png") return { blob, quality: q, fits: !maxBytes || blob.size <= maxBytes };
  while (blob.size > maxBytes && q > 0.5) {
    q = Math.max(0.5, Math.round((q - 0.08) * 100) / 100);
    blob = await encodeCanvas(canvas, type, q);
  }
  return { blob, quality: q, fits: blob.size <= maxBytes };
}

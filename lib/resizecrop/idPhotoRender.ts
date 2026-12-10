// Browser-only: draws the ID photo frame (position, background, brightness) at preview or full size.

import { context2d, makeCanvas } from "./browser.ts";
import { adjustBrightnessContrast, applyBackground, backgroundMask, borderSpread, hexToRgb, sideLightDifference } from "./bgReplace.ts";
import type { View } from "./idPhotoView.ts";

type Source = CanvasImageSource & { width: number; height: number };

export type FrameOptions = {
  bgColor: string;
  replaceBg: boolean;
  /** 0..100 */
  tolerance: number;
  /** pixels at output size, scaled with the preview */
  feather: number;
  brightness: number;
  contrast: number;
};

export type FrameResult = { canvas: HTMLCanvasElement; spread: number; sideLight: number };

/**
 * Draws `source` into a frame of outW x outH "output pixels", multiplied by `scale` (1 = full size).
 * `kk` is how much smaller `source` is than the original photo (1 = original), so previews can use a small copy.
 */
export function renderIdFrame(source: Source, kk: number, view: View, outW: number, outH: number, scale: number, o: FrameOptions): FrameResult {
  const w = Math.max(1, Math.round(outW * scale));
  const h = Math.max(1, Math.round(outH * scale));
  const canvas = makeCanvas(w, h);
  const ctx = context2d(canvas, { willReadFrequently: true });
  ctx.fillStyle = o.replaceBg ? o.bgColor : "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((view.rot * Math.PI) / 180);
  ctx.scale(view.s / kk, view.s / kk);
  ctx.translate(-view.cx * kk, -view.cy * kk);
  ctx.drawImage(source, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const image = ctx.getImageData(0, 0, w, h);
  const spread = borderSpread(image.data, w, h);
  const sideLight = sideLightDifference(image.data, w, h);
  adjustBrightnessContrast(image.data, o.brightness, o.contrast);
  if (o.replaceBg) {
    const mask = backgroundMask(image.data, w, h, o.tolerance, Math.round(o.feather * scale));
    applyBackground(image.data, mask, hexToRgb(o.bgColor));
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, spread, sideLight };
}

type FaceBox = { boundingBox: { x: number; y: number; width: number; height: number }; landmarks?: { type?: string; locations: { x: number; y: number }[] }[] };
type FaceDetectorCtor = new (o?: { fastMode?: boolean; maxDetectedFaces?: number }) => { detect(img: ImageBitmap): Promise<FaceBox[]> };

/** True when the browser has the built-in Face Detector (Chrome on Android and some desktop builds). */
export function faceDetectorAvailable(): boolean {
  return typeof window !== "undefined" && "FaceDetector" in window;
}

export type DetectedHead = { count: number; crown?: { x: number; y: number }; chin?: { x: number; y: number }; rollDeg?: number };

/** Estimates crown and chin (in source pixels) from the browser's face detector; the person adjusts the result. */
export async function detectHead(bitmap: ImageBitmap): Promise<DetectedHead> {
  const Ctor = (window as unknown as { FaceDetector?: FaceDetectorCtor }).FaceDetector;
  if (!Ctor) return { count: 0 };
  const faces = await new Ctor({ fastMode: false, maxDetectedFaces: 3 }).detect(bitmap);
  if (faces.length !== 1) return { count: faces.length };
  const b = faces[0].boundingBox;
  const cx = b.x + b.width / 2;
  let rollDeg: number | undefined;
  const eyes = faces[0].landmarks?.filter((l) => l.type === "eye" && l.locations.length) ?? [];
  if (eyes.length >= 2) {
    const [a, c] = eyes.map((e) => e.locations[0]).sort((p, q) => p.x - q.x);
    rollDeg = (Math.atan2(c.y - a.y, c.x - a.x) * 180) / Math.PI;
  }
  // The detector box runs from the brow to the chin; the crown is a little above it.
  return { count: 1, crown: { x: cx, y: b.y - b.height * 0.28 }, chin: { x: cx, y: b.y + b.height * 1.02 }, rollDeg };
}

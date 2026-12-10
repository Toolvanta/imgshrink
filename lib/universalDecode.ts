import { decodeBmp, isBmpSignature, isIcoSignature, parseIcoFrames } from "./bmpIco";
import { decodeHeicToBlob, isHeicFile } from "./heic";
import { decodeUncompressedTiff, isTiffSignature } from "./tiff";

export interface UniversalDecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  detectedFormat: string;
  cleanup: () => void;
}

function rgbaToCanvas(
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable.");
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

async function decodeNativeBlob(
  blob: Blob,
  detectedFormat: string,
): Promise<UniversalDecodedImage> {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      detectedFormat,
      cleanup: () => bitmap.close(),
    };
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image in this browser."));
        el.src = url;
      });
      return {
        source: img,
        width: img.naturalWidth || img.width || 1024,
        height: img.naturalHeight || img.height || 1024,
        detectedFormat,
        cleanup: () => URL.revokeObjectURL(url),
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  }
}

/**
 * Decodes PNG, JPG, WebP, AVIF, GIF, SVG, HEIC/HEIF, BMP, ICO, or baseline TIFF into a drawable CanvasImageSource.
 */
export async function decodeUniversalImage(file: File): Promise<UniversalDecodedImage> {
  if (await isHeicFile(file)) {
    const pngBlob = await decodeHeicToBlob(file, "image/png");
    return decodeNativeBlob(pngBlob, "HEIC");
  }

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (isBmpSignature(head)) {
    const full = new Uint8Array(await file.arrayBuffer());
    const bmp = decodeBmp(full);
    const canvas = rgbaToCanvas(bmp.width, bmp.height, bmp.data);
    return {
      source: canvas,
      width: bmp.width,
      height: bmp.height,
      detectedFormat: "BMP",
      cleanup: () => {
        canvas.width = 0;
        canvas.height = 0;
      },
    };
  }

  if (isIcoSignature(head)) {
    const full = new Uint8Array(await file.arrayBuffer());
    const frames = parseIcoFrames(full);
    const best = frames[0];
    if (!best) throw new Error("ICO file contains no frames.");
    const frameBlob = new Blob([new Uint8Array(best.payload)], {
      type: best.isPng ? "image/png" : "image/bmp",
    });
    return decodeNativeBlob(frameBlob, "ICO");
  }

  if (isTiffSignature(head)) {
    const full = new Uint8Array(await file.arrayBuffer());
    const tiff = decodeUncompressedTiff(full);
    const canvas = rgbaToCanvas(tiff.width, tiff.height, tiff.rgba);
    return {
      source: canvas,
      width: tiff.width,
      height: tiff.height,
      detectedFormat: "TIFF",
      cleanup: () => {
        canvas.width = 0;
        canvas.height = 0;
      },
    };
  }

  const mime = (file.type || "").replace("image/", "").toUpperCase() || "IMAGE";
  return decodeNativeBlob(file, mime);
}

const mimeSupportCache = new Map<string, boolean>();

export async function canvasSupportsMime(mime: string): Promise<boolean> {
  const cached = mimeSupportCache.get(mime);
  if (cached !== undefined) return cached;
  if (typeof document === "undefined") return false;
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 2;
  const ok = await new Promise<boolean>((resolve) => {
    c.toBlob((blob) => resolve(Boolean(blob && blob.type === mime)), mime, 0.8);
  });
  mimeSupportCache.set(mime, ok);
  return ok;
}

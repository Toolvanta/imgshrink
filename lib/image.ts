// Browser-only image helpers shared by the tools in this project.

export type OutputType = "image/jpeg" | "image/png" | "image/webp";

export const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const LABEL: Record<OutputType, string> = { "image/jpeg": "JPG", "image/png": "PNG", "image/webp": "WebP" };

export async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("no size");
    return img;
  } catch {
    throw new Error("This browser can't open this file. Try a JPG, PNG, WebP, GIF, BMP, AVIF or SVG image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws the image at the given size. A background colour is painted first (needed for JPG). */
export function drawImage(
  img: CanvasImageSource,
  width: number,
  height: number,
  background?: string,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create a drawing canvas.");
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

/** Encodes a canvas. Throws when the browser silently falls back to PNG for an unsupported type. */
export async function encode(canvas: HTMLCanvasElement, type: OutputType, quality?: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, type === "image/png" ? undefined : quality),
  );
  if (!blob || blob.type !== type) throw new Error(`This browser can't save ${LABEL[type]} files. Try another format.`);
  return blob;
}

/** Picks an output type for "keep the original format": JPG, PNG and WebP stay, others become JPG. */
export function sameFormat(file: File): OutputType {
  return file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
}

import { drawImage, encode, LABEL, loadImage, type OutputType } from "../lib/image";

export type OutputFormat = { type: OutputType; ext: string; label: string; lossy: boolean };

export const FORMATS: OutputFormat[] = [
  { type: "image/jpeg", ext: "jpg", label: LABEL["image/jpeg"], lossy: true },
  { type: "image/png", ext: "png", label: LABEL["image/png"], lossy: false },
  { type: "image/webp", ext: "webp", label: LABEL["image/webp"], lossy: true },
];

/** Draws the image on a canvas and saves it in the chosen format. */
export async function convertImage(
  file: File,
  format: OutputFormat,
  quality: number,
  background: string,
): Promise<Blob> {
  const img = await loadImage(file);
  // JPG has no transparency, so fill the background first.
  const canvas = drawImage(
    img,
    img.naturalWidth,
    img.naturalHeight,
    format.type === "image/jpeg" ? background : undefined,
  );
  return encode(canvas, format.type, quality);
}

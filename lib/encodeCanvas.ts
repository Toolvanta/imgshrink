import { encodeBmp24, encodeIco } from "./bmpIco";

export type OutputMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif"
  | "image/bmp"
  | "image/x-icon";

export function extForMime(mime: OutputMime): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/avif") return "avif";
  if (mime === "image/bmp") return "bmp";
  if (mime === "image/x-icon") return "ico";
  return "jpg";
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 255,
      parseInt(clean[1] + clean[1], 16) || 255,
      parseInt(clean[2] + clean[2], 16) || 255,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 255,
      parseInt(clean.slice(2, 4), 16) || 255,
      parseInt(clean.slice(4, 6), 16) || 255,
    ];
  }
  return [255, 255, 255];
}

export async function canvasToEncodedBlob(
  canvas: HTMLCanvasElement,
  mime: OutputMime,
  quality = 0.88,
  opaqueBgHex = "#ffffff",
): Promise<Blob> {
  if (mime === "image/bmp") {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const bytes = encodeBmp24(data, canvas.width, canvas.height, parseHexRgb(opaqueBgHex));
    return new Blob([new Uint8Array(bytes)], { type: "image/bmp" });
  }

  if (mime === "image/x-icon") {
    const sizes = [16, 32, 48, 64, 128, 256];
    const entries: { width: number; height: number; pngBytes: Uint8Array }[] = [];
    for (const s of sizes) {
      const c = document.createElement("canvas");
      c.width = s;
      c.height = s;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      // Fit square preserving aspect ratio
      const scale = Math.min(s / canvas.width, s / canvas.height);
      const dw = canvas.width * scale;
      const dh = canvas.height * scale;
      ctx.drawImage(canvas, (s - dw) / 2, (s - dh) / 2, dw, dh);
      const pngBlob = await new Promise<Blob>((resolve, reject) =>
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG frame failed"))), "image/png"),
      );
      entries.push({ width: s, height: s, pngBytes: new Uint8Array(await pngBlob.arrayBuffer()) });
    }
    const ico = encodeIco(entries);
    return new Blob([new Uint8Array(ico)], { type: "image/x-icon" });
  }

  let targetCanvas = canvas;
  if (mime === "image/jpeg") {
    const flat = document.createElement("canvas");
    flat.width = canvas.width;
    flat.height = canvas.height;
    const fctx = flat.getContext("2d");
    if (fctx) {
      fctx.fillStyle = opaqueBgHex;
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(canvas, 0, 0);
      targetCanvas = flat;
    }
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    targetCanvas.toBlob(resolve, mime, mime === "image/png" ? undefined : quality),
  );
  if (!blob) throw new Error(`Browser could not encode ${mime}.`);
  return blob;
}

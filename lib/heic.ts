const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

export async function isHeicFile(file: Blob & { name?: string }): Promise<boolean> {
  const mime = (file.type || "").toLowerCase();
  if (mime === "image/heic" || mime === "image/heif" || mime === "image/heic-sequence" || mime === "image/heif-sequence") {
    return true;
  }
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".heic") || name.endsWith(".heif")) {
    return true;
  }
  try {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (head.length < 12) return false;
    const box = String.fromCharCode(head[4], head[5], head[6], head[7]);
    const brand = String.fromCharCode(head[8], head[9], head[10], head[11]).toLowerCase();
    return box === "ftyp" && HEIC_BRANDS.has(brand);
  } catch {
    return false;
  }
}

/**
 * Decodes a HEIC/HEIF file lazily in the browser via MIT-licensed WASM (`heic-to`).
 * Never imported until a HEIC/HEIF file is actually dropped.
 */
export async function decodeHeicToBlob(
  file: Blob,
  type: "image/jpeg" | "image/png" = "image/png",
  quality = 0.92,
): Promise<Blob> {
  const { heicTo } = await import("heic-to/next");
  try {
    return await heicTo({ blob: file, type, quality });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not decode HEIC image.";
    throw new Error(`HEIC decode failed: ${msg}`);
  }
}

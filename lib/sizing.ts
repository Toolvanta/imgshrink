/** Scales width/height down (never up) to fit inside the optional max box, keeping the aspect ratio. */
export function fitWithin(
  width: number,
  height: number,
  maxWidth?: number,
  maxHeight?: number,
): { width: number; height: number } {
  let scale = 1;
  if (maxWidth && width > maxWidth) scale = Math.min(scale, maxWidth / width);
  if (maxHeight && height > maxHeight) scale = Math.min(scale, maxHeight / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Binary search for the highest quality whose encoded size is <= targetBytes.
 * Returns null when even the lowest quality is too big (the caller should shrink the image).
 */
export async function searchQuality(
  sizeAt: (quality: number) => Promise<number>,
  targetBytes: number,
  min = 0.05,
  max = 0.95,
  steps = 8,
): Promise<number | null> {
  if ((await sizeAt(max)) <= targetBytes) return max;
  if ((await sizeAt(min)) > targetBytes) return null;
  let lo = min;
  let hi = max;
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if ((await sizeAt(mid)) <= targetBytes) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** "200", "200kb", "1.5 MB" -> bytes (KB/MB = 1024-based). null when it can't be read. */
export function parseSize(text: string): number | null {
  const m = text.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(b|kb|k|mb|m)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2] ?? "kb";
  const bytes = unit.startsWith("m") ? n * 1024 * 1024 : unit === "b" ? n : n * 1024;
  return bytes > 0 ? Math.round(bytes) : null;
}

export interface PortalSizePreset {
  id: string;
  label: string;
  minKb: number;
  maxKb: number;
  signatureMode?: boolean;
  hint: string;
}

export const PORTAL_SIZE_PRESETS: PortalSizePreset[] = [
  { id: "custom", label: "Custom KB limit", minKb: 0, maxKb: 100, hint: "Any size up to your cap" },
  { id: "govt-20-50", label: "Govt Form Photo (20 to 50 KB)", minKb: 20, maxKb: 50, hint: "Standard portal photo upload" },
  { id: "sig-10-20", label: "Signature (10 to 20 KB)", minKb: 10, maxKb: 20, signatureMode: true, hint: "Clean white background + crisp ink" },
  { id: "passport-50", label: "Passport / Visa Portal (< 50 KB)", minKb: 15, maxKb: 50, hint: "Online visa upload limit" },
  { id: "email-100", label: "Email Attachment (< 100 KB)", minKb: 0, maxKb: 100, hint: "Fast send on slow mobile data" },
  { id: "web-200", label: "Web Hero / Blog (< 200 KB)", minKb: 0, maxKb: 200, hint: "LCP friendly article hero image" },
  { id: "share-500", label: "High Quality Share (< 500 KB)", minKb: 0, maxKb: 500, hint: "Crisp detail under half a megabyte" },
];

export interface RangeEncodeResult {
  blob: Blob;
  quality: number;
  scale: number;
  status: "hit" | "below-min" | "above-max";
  note: string;
}

/**
 * Searches quality and optional downscale factors to hit `[minBytes, maxBytes]`.
 */
export async function searchTargetRange(
  encodeAt: (quality: number, scale: number) => Promise<Blob>,
  targetMaxBytes: number,
  targetMinBytes = 0,
): Promise<RangeEncodeResult> {
  const scales = [1, 0.85, 0.72, 0.58, 0.45, 0.34, 0.25];
  let bestHit: { blob: Blob; quality: number; scale: number } | null = null;
  let smallestSeen: { blob: Blob; quality: number; scale: number } | null = null;

  for (const scale of scales) {
    // First check min quality at this scale
    const minProbe = await encodeAt(0.08, scale);
    if (!smallestSeen || minProbe.size < smallestSeen.blob.size) {
      smallestSeen = { blob: minProbe, quality: 0.08, scale };
    }
    if (minProbe.size > targetMaxBytes) {
      // Need a smaller scale
      continue;
    }

    // Binary search quality in [0.08, 0.96] for largest size <= targetMaxBytes
    let lo = 0.08;
    let hi = 0.96;
    let scaleBest = { blob: minProbe, quality: lo, scale };
    for (let step = 0; step < 8; step++) {
      const mid = Math.round(((lo + hi) / 2) * 100) / 100;
      const probe = await encodeAt(mid, scale);
      if (probe.size <= targetMaxBytes) {
        scaleBest = { blob: probe, quality: mid, scale };
        lo = mid;
      } else {
        hi = mid;
      }
      if (hi - lo < 0.02) break;
    }

    bestHit = scaleBest;
    break;
  }

  if (!bestHit) {
    if (!smallestSeen) {
      throw new Error("Could not encode image at any target scale.");
    }
    return {
      blob: smallestSeen.blob,
      quality: smallestSeen.quality,
      scale: smallestSeen.scale,
      status: "above-max",
      note: "Could not fit cleanly under the cap without heavy shrinking; switch to WebP/AVIF or set smaller dimensions.",
    };
  }

  const chosen = bestHit;
  if (targetMinBytes > 0 && chosen.blob.size < targetMinBytes) {
    // Retry at max quality on scale=1 to raise size
    const maxProbe = await encodeAt(0.98, 1);
    if (maxProbe.size <= targetMaxBytes && maxProbe.size >= targetMinBytes) {
      return {
        blob: maxProbe,
        quality: 0.98,
        scale: 1,
        status: "hit",
        note: "Inside target KB range.",
      };
    }
    const useBlob = maxProbe.size <= targetMaxBytes ? maxProbe : chosen.blob;
    const useQ = maxProbe.size <= targetMaxBytes ? 0.98 : chosen.quality;
    return {
      blob: useBlob,
      quality: useQ,
      scale: maxProbe.size <= targetMaxBytes ? 1 : chosen.scale,
      status: "below-min",
      note: "Image is simpler than the minimum KB floor even at high quality. Try PNG or slightly larger pixel dimensions.",
    };
  }

  return {
    blob: chosen.blob,
    quality: chosen.quality,
    scale: chosen.scale,
    status: "hit",
    note: chosen.scale < 1
      ? `Resized to ${Math.round(chosen.scale * 100)}% scale to meet the KB limit cleanly.`
      : "Matched at full dimensions.",
  };
}

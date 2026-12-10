/** Pure-TS pixel processing helpers shared across edit, cleanup, form, and print tools. */

const clampByte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

export type FilterOptions = {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  warmth: number; // -100..100
  sharpen: number; // 0..100
  blur: number; // 0..10 px
};

export const FILTER_DEFAULTS: FilterOptions = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  sharpen: 0,
  blur: 0,
};

/** Fast separable box blur approximation on RGBA. */
export function boxBlur(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const r = Math.min(12, Math.max(0, Math.round(radius)));
  if (r === 0) return new Uint8ClampedArray(src);
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const div = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const sx = Math.min(w - 1, Math.max(0, x + k));
        const p = (rowOff + sx) * 4;
        sr += src[p];
        sg += src[p + 1];
        sb += src[p + 2];
        sa += src[p + 3];
      }
      const di = (rowOff + x) * 4;
      tmp[di] = Math.round(sr / div);
      tmp[di + 1] = Math.round(sg / div);
      tmp[di + 2] = Math.round(sb / div);
      tmp[di + 3] = Math.round(sa / div);
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const sy = Math.min(h - 1, Math.max(0, y + k));
        const p = (sy * w + x) * 4;
        sr += tmp[p];
        sg += tmp[p + 1];
        sb += tmp[p + 2];
        sa += tmp[p + 3];
      }
      const di = (y * w + x) * 4;
      dst[di] = Math.round(sr / div);
      dst[di + 1] = Math.round(sg / div);
      dst[di + 2] = Math.round(sb / div);
      dst[di + 3] = Math.round(sa / div);
    }
  }
  return dst;
}

/** Unsharp mask on RGBA pixels. */
export function sharpenRgba(src: Uint8ClampedArray, w: number, h: number, amount: number, radius = 1): Uint8ClampedArray {
  if (amount <= 0) return new Uint8ClampedArray(src);
  const blurred = boxBlur(src, w, h, Math.max(1, radius));
  const out = new Uint8ClampedArray(src.length);
  const k = amount / 40;
  for (let i = 0; i < src.length; i += 4) {
    out[i] = clampByte(src[i] + (src[i] - blurred[i]) * k);
    out[i + 1] = clampByte(src[i + 1] + (src[i + 1] - blurred[i + 1]) * k);
    out[i + 2] = clampByte(src[i + 2] + (src[i + 2] - blurred[i + 2]) * k);
    out[i + 3] = src[i + 3];
  }
  return out;
}

/** Applies brightness, contrast, saturation, warmth, blur, and sharpen. */
export function applyAdjustments(src: Uint8ClampedArray, w: number, h: number, opts: FilterOptions): Uint8ClampedArray {
  const buf = opts.blur > 0 ? boxBlur(src, w, h, opts.blur) : new Uint8ClampedArray(src);
  const cFactor = (259 * (opts.contrast * 2.55 + 255)) / (255 * (259 - opts.contrast * 2.55));
  const bDelta = (opts.brightness / 100) * 128;
  const satScale = 1 + opts.saturation / 100;
  const warmShift = (opts.warmth / 100) * 36;

  for (let i = 0; i < buf.length; i += 4) {
    let r = buf[i] + bDelta + warmShift;
    let g = buf[i + 1] + bDelta;
    let b = buf[i + 2] + bDelta - warmShift;

    if (opts.contrast !== 0) {
      r = cFactor * (r - 128) + 128;
      g = cFactor * (g - 128) + 128;
      b = cFactor * (b - 128) + 128;
    }

    if (opts.saturation !== 0) {
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = luma + (r - luma) * satScale;
      g = luma + (g - luma) * satScale;
      b = luma + (b - luma) * satScale;
    }

    buf[i] = clampByte(r);
    buf[i + 1] = clampByte(g);
    buf[i + 2] = clampByte(b);
  }

  if (opts.sharpen > 0) {
    return sharpenRgba(buf, w, h, opts.sharpen, 1);
  }
  return buf;
}

/** Applies film grain and vignette overlay. */
export function applyGrainAndVignette(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { grainAmount: number; grainSize: number; vignetteStrength: number; vignetteShape: "radial" | "soft" },
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src);
  const gAmt = Math.max(0, Math.min(100, opts.grainAmount));
  const gCell = Math.max(1, Math.min(4, Math.round(opts.grainSize)));
  const vig = Math.max(0, Math.min(100, opts.vignetteStrength)) / 100;

  let seed = 424242;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) - 0.5;
  };

  // Precompute grain map at grainSize blocks
  const cols = Math.ceil(w / gCell);
  const rows = Math.ceil(h / gCell);
  const noiseGrid = new Float32Array(cols * rows);
  if (gAmt > 0) {
    for (let i = 0; i < noiseGrid.length; i++) noiseGrid[i] = nextRand() * gAmt * 1.4;
  }

  const cx = w / 2;
  const cy = h / 2;
  const maxDist = Math.hypot(cx, cy) || 1;

  for (let y = 0; y < h; y++) {
    const gy = Math.floor(y / gCell) * cols;
    const ny = (y - cy) / (cy || 1);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const g = gAmt > 0 ? noiseGrid[gy + Math.floor(x / gCell)] : 0;

      let vMul = 1;
      if (vig > 0) {
        const nx = (x - cx) / (cx || 1);
        const dist = opts.vignetteShape === "radial" ? Math.hypot(x - cx, y - cy) / maxDist : Math.max(Math.abs(nx), Math.abs(ny));
        const falloff = Math.max(0, (dist - 0.35) / 0.65);
        vMul = 1 - vig * falloff * falloff;
      }

      out[i] = clampByte((out[i] + g) * vMul);
      out[i + 1] = clampByte((out[i + 1] + g) * vMul);
      out[i + 2] = clampByte((out[i + 2] + g) * vMul);
    }
  }
  return out;
}

/** High-contrast white-paper cleaner for scanned signatures. */
export function cleanSignatureRgba(src: Uint8ClampedArray, w: number, h: number, whiteClip = 185, darkBoost = 1.6): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < w * h * 4; i += 4) {
    const a = src[i + 3];
    if (a < 32) {
      out[i] = 255;
      out[i + 1] = 255;
      out[i + 2] = 255;
      out[i + 3] = 255;
      continue;
    }
    const lum = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    let g = lum >= whiteClip ? 255 : Math.max(0, (lum / whiteClip) ** darkBoost * 210);
    g = clampByte(g);
    out[i] = g;
    out[i + 1] = g;
    out[i + 2] = g;
    out[i + 3] = 255;
  }
  return out;
}

/** Grayscale conversion tailored for black-and-white printers. */
export function grayscalePrintRgba(
  src: Uint8ClampedArray,
  opts: { brightness: number; contrast: number; inkSave: boolean },
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const cFactor = (259 * (opts.contrast * 2.55 + 255)) / (255 * (259 - opts.contrast * 2.55));
  const bDelta = (opts.brightness / 100) * 128 + (opts.inkSave ? 24 : 0);
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    let g = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2] + bDelta;
    if (opts.contrast !== 0) g = cFactor * (g - 128) + 128;
    if (opts.inkSave && g < 200) g = 45 + (g / 200) * 160;
    const v = clampByte(g);
    out[i] = v;
    out[i + 1] = v;
    out[i + 2] = v;
    out[i + 3] = a;
  }
  return out;
}

/** Removes pixels matching target RGB within tolerance + feather, making them transparent. */
export function eraseColorToAlpha(
  src: Uint8ClampedArray,
  target: [number, number, number],
  tolerance: number,
  feather = 12,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src);
  const maxTol = (tolerance / 100) * 442;
  const featherSpan = Math.max(1, (feather / 100) * 120);
  for (let i = 0; i < out.length; i += 4) {
    const dr = out[i] - target[0];
    const dg = out[i + 1] - target[1];
    const db = out[i + 2] - target[2];
    const dist = Math.hypot(dr, dg, db);
    if (dist <= maxTol) {
      out[i + 3] = 0;
    } else if (dist < maxTol + featherSpan) {
      const ratio = (dist - maxTol) / featherSpan;
      out[i + 3] = Math.round(out[i + 3] * ratio);
    }
  }
  return out;
}

/** Computes bounding box of non-transparent (or non-white for signature) pixels. */
export function findContentBounds(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  mode: "alpha" | "nonwhite" = "alpha",
  threshold = 12,
): { x: number; y: number; w: number; h: number } | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const keep =
        mode === "alpha"
          ? rgba[i + 3] > threshold
          : rgba[i + 3] > 32 && (rgba[i] < 255 - threshold || rgba[i + 1] < 255 - threshold || rgba[i + 2] < 255 - threshold);
      if (keep) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Simple noise reduction + unsharp filter. */
export function denoiseAndSharpen(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { sharpen: number; radius: number; denoise: number },
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(src);
  if (opts.denoise > 0) {
    const smooth = boxBlur(buf, w, h, 1);
    const blend = Math.min(1, opts.denoise / 100);
    for (let i = 0; i < buf.length; i += 4) {
      const diff = Math.abs(buf[i] - smooth[i]) + Math.abs(buf[i + 1] - smooth[i + 1]) + Math.abs(buf[i + 2] - smooth[i + 2]);
      // Edge-preserving mix: smooth flat noise strongly, preserve high-contrast edges
      const edgeWeight = Math.max(0.15, 1 - diff / 90) * blend;
      buf[i] = clampByte(buf[i] * (1 - edgeWeight) + smooth[i] * edgeWeight);
      buf[i + 1] = clampByte(buf[i + 1] * (1 - edgeWeight) + smooth[i + 1] * edgeWeight);
      buf[i + 2] = clampByte(buf[i + 2] * (1 - edgeWeight) + smooth[i + 2] * edgeWeight);
    }
  }
  if (opts.sharpen > 0) {
    return sharpenRgba(buf, w, h, opts.sharpen, opts.radius);
  }
  return buf;
}

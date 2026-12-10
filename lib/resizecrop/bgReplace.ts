// Plain-background replacement and photo measurements on RGBA pixel data. No DOM.

export type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function ringWidth(w: number, h: number): number {
  return Math.max(1, Math.round(Math.min(w, h) * 0.03));
}

const inRing = (x: number, y: number, w: number, h: number, t: number) => x < t || x >= w - t || y < t || y >= h - t;

/** Mean colour of the outer ring of the picture (what the wall behind the person looks like). */
export function borderColor(data: Uint8ClampedArray | Uint8Array, w: number, h: number): Rgb {
  const t = ringWidth(w, h);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inRing(x, y, w, h, t)) continue;
      const i = (y * w + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  return n ? [r / n, g / n, b / n] : [255, 255, 255];
}

/** Box blur (two passes) of a 0..1 mask. */
export function blurMask(mask: Float32Array, w: number, h: number, radius: number): Float32Array {
  let src = mask;
  for (let pass = 0; pass < 2; pass++) {
    const tmp = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let n = 0;
        for (let k = -radius; k <= radius; k++) {
          const xx = x + k;
          if (xx >= 0 && xx < w) {
            sum += src[y * w + xx];
            n++;
          }
        }
        tmp[y * w + x] = sum / n;
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let n = 0;
        for (let k = -radius; k <= radius; k++) {
          const yy = y + k;
          if (yy >= 0 && yy < h) {
            sum += tmp[yy * w + x];
            n++;
          }
        }
        out[y * w + x] = sum / n;
      }
    }
    src = out;
  }
  return src;
}

/**
 * Background mask (1 = background, 0 = person) found by flood fill from the picture edge over pixels close to the edge colour.
 * `tolerance` is 0..100. `feather` softens the mask edge in pixels.
 */
export function backgroundMask(data: Uint8ClampedArray | Uint8Array, w: number, h: number, tolerance: number, feather = 0): Float32Array {
  const ref = borderColor(data, w, h);
  const limit = Math.max(0, tolerance) * 2.2;
  const near = (i: number) => Math.hypot(data[i * 4] - ref[0], data[i * 4 + 1] - ref[1], data[i * 4 + 2] - ref[2]) <= limit;
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let top = 0;
  const push = (i: number) => {
    if (!seen[i] && near(i)) {
      seen[i] = 1;
      stack[top++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (top > 0) {
    const i = stack[--top];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  const mask = new Float32Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = seen[i];
  return feather > 0 ? blurMask(mask, w, h, Math.round(feather)) : mask;
}

/** Paints `color` where the mask says background, in place. */
export function applyBackground(data: Uint8ClampedArray, mask: Float32Array, color: Rgb): void {
  for (let i = 0; i < mask.length; i++) {
    const m = mask[i];
    if (m <= 0) continue;
    const o = i * 4;
    data[o] = data[o] * (1 - m) + color[0] * m;
    data[o + 1] = data[o + 1] * (1 - m) + color[1] * m;
    data[o + 2] = data[o + 2] * (1 - m) + color[2] * m;
    data[o + 3] = 255;
  }
}

const luma = (data: Uint8ClampedArray | Uint8Array, i: number) => data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

/** Standard deviation of brightness in the outer ring (0 = perfectly plain background). */
export function borderSpread(data: Uint8ClampedArray | Uint8Array, w: number, h: number): number {
  const t = ringWidth(w, h);
  let sum = 0;
  let sq = 0;
  let n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inRing(x, y, w, h, t)) continue;
      const l = luma(data, (y * w + x) * 4);
      sum += l;
      sq += l * l;
      n++;
    }
  }
  if (!n) return 0;
  const mean = sum / n;
  return Math.sqrt(Math.max(0, sq / n - mean * mean));
}

/** Brightness difference between the left and right half of the middle of the picture (strong side light or shadow). */
export function sideLightDifference(data: Uint8ClampedArray | Uint8Array, w: number, h: number): number {
  const x0 = Math.floor(w * 0.25);
  const x1 = Math.ceil(w * 0.75);
  const y0 = Math.floor(h * 0.25);
  const y1 = Math.ceil(h * 0.75);
  const mid = Math.floor(w / 2);
  let left = 0;
  let right = 0;
  let nl = 0;
  let nr = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const l = luma(data, (y * w + x) * 4);
      if (x < mid) {
        left += l;
        nl++;
      } else {
        right += l;
        nr++;
      }
    }
  }
  return nl && nr ? Math.abs(left / nl - right / nr) : 0;
}

/** Brightness (-100..100) and contrast (-100..100), in place. */
export function adjustBrightnessContrast(data: Uint8ClampedArray, brightness: number, contrast: number): void {
  if (!brightness && !contrast) return;
  const c = (contrast / 100) * 255;
  const factor = (259 * (c + 255)) / (255 * (259 - c));
  const b = (brightness / 100) * 128;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = factor * (data[i] - 128) + 128 + b;
    data[i + 1] = factor * (data[i + 1] - 128) + 128 + b;
    data[i + 2] = factor * (data[i + 2] - 128) + 128 + b;
  }
}

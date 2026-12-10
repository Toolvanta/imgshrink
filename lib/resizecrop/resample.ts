// Pure-JS image resampling on RGBA buffers (runs in a worker). No DOM.

export type Method = "lanczos" | "bilinear" | "nearest";

type Kernel = { support: number; fn: (x: number) => number };

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
const KERNELS: Record<Exclude<Method, "nearest">, Kernel> = {
  lanczos: { support: 3, fn: (x) => (Math.abs(x) < 3 ? sinc(x) * sinc(x / 3) : 0) },
  bilinear: { support: 1, fn: (x) => Math.max(0, 1 - Math.abs(x)) },
};

type Weights = { start: Int32Array; count: Int32Array; values: Float32Array; stride: number };

function buildWeights(srcLen: number, dstLen: number, kernel: Kernel): Weights {
  const scale = dstLen / srcLen;
  const filterScale = Math.max(1, 1 / scale); // widen the kernel when shrinking (anti-aliasing)
  const radius = kernel.support * filterScale;
  const stride = Math.ceil(radius * 2) + 2;
  const start = new Int32Array(dstLen);
  const count = new Int32Array(dstLen);
  const values = new Float32Array(dstLen * stride);
  for (let i = 0; i < dstLen; i++) {
    const center = (i + 0.5) / scale;
    const from = Math.max(0, Math.floor(center - radius));
    const to = Math.min(srcLen - 1, Math.ceil(center + radius));
    let sum = 0;
    let n = 0;
    for (let j = from; j <= to && n < stride; j++, n++) {
      const w = kernel.fn((j + 0.5 - center) / filterScale);
      values[i * stride + n] = w;
      sum += w;
    }
    if (sum !== 0) for (let k = 0; k < n; k++) values[i * stride + k] /= sum;
    start[i] = from;
    count[i] = n;
  }
  return { start, count, values, stride };
}

/** Resizes straight-alpha RGBA data. Colour is weighted by alpha so transparent edges do not bleed. */
export function resizeRGBA(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
  method: Method = "lanczos",
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dw * dh * 4);
  if (method === "nearest") {
    for (let y = 0; y < dh; y++) {
      const sy = Math.min(sh - 1, Math.floor(((y + 0.5) * sh) / dh));
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(sw - 1, Math.floor(((x + 0.5) * sw) / dw));
        const si = (sy * sw + sx) * 4;
        const di = (y * dw + x) * 4;
        out[di] = src[si];
        out[di + 1] = src[si + 1];
        out[di + 2] = src[si + 2];
        out[di + 3] = src[si + 3];
      }
    }
    return out;
  }
  const kernel = KERNELS[method];
  const wx = buildWeights(sw, dw, kernel);
  const wy = buildWeights(sh, dh, kernel);
  // Pass 1 (horizontal): sw -> dw, keeping sh rows, in premultiplied float channels.
  const tmp = new Float32Array(dw * sh * 4);
  for (let y = 0; y < sh; y++) {
    const row = y * sw * 4;
    for (let x = 0; x < dw; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      const base = x * wx.stride;
      const from = wx.start[x];
      for (let k = 0; k < wx.count[x]; k++) {
        const w = wx.values[base + k];
        const si = row + (from + k) * 4;
        const al = src[si + 3];
        r += src[si] * al * w;
        g += src[si + 1] * al * w;
        b += src[si + 2] * al * w;
        a += al * w;
      }
      const ti = (y * dw + x) * 4;
      tmp[ti] = r;
      tmp[ti + 1] = g;
      tmp[ti + 2] = b;
      tmp[ti + 3] = a;
    }
  }
  // Pass 2 (vertical), then un-premultiply.
  for (let y = 0; y < dh; y++) {
    const base = y * wy.stride;
    const from = wy.start[y];
    for (let x = 0; x < dw; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let k = 0; k < wy.count[y]; k++) {
        const w = wy.values[base + k];
        const ti = ((from + k) * dw + x) * 4;
        r += tmp[ti] * w;
        g += tmp[ti + 1] * w;
        b += tmp[ti + 2] * w;
        a += tmp[ti + 3] * w;
      }
      const di = (y * dw + x) * 4;
      if (a > 0.0001) {
        out[di] = r / a;
        out[di + 1] = g / a;
        out[di + 2] = b / a;
      }
      out[di + 3] = a;
    }
  }
  return out;
}

/** Unsharp mask applied to RGB (amount 0..100). Returns a new buffer. */
export function unsharp(src: Uint8ClampedArray, w: number, h: number, amount: number): Uint8ClampedArray {
  if (amount <= 0) return src;
  const k = (amount / 100) * 1.2;
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.min(h - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.min(w - 1, Math.max(0, x + dx));
            sum += src[(yy * w + xx) * 4 + c] * (dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1);
          }
        }
        const blur = sum / 16;
        out[i + c] = src[i + c] + (src[i + c] - blur) * k;
      }
      out[i + 3] = src[i + 3];
    }
  }
  return out;
}

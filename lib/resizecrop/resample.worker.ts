// Web Worker: resamples RGBA pixel data off the main thread.
import { resizeRGBA, unsharp, type Method } from "./resample.ts";

export type ResampleRequest = {
  pixels: ArrayBuffer;
  sw: number;
  sh: number;
  dw: number;
  dh: number;
  method: Method;
  sharpen: number;
};

self.onmessage = (ev: MessageEvent<ResampleRequest>) => {
  try {
    const { pixels, sw, sh, dw, dh, method, sharpen } = ev.data;
    let out = resizeRGBA(new Uint8ClampedArray(pixels), sw, sh, dw, dh, method);
    if (sharpen > 0) out = unsharp(out, dw, dh, sharpen);
    (self as unknown as Worker).postMessage({ type: "result", data: out.buffer }, [out.buffer]);
  } catch (e) {
    (self as unknown as Worker).postMessage({ type: "error", error: e instanceof Error ? e.message : "Resize failed" });
  }
};

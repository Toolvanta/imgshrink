// Turns the Image Resizer settings into a concrete output size for one source image. No DOM.

import {
  checkOutputSize,
  defaultDpi,
  fitInsideBox,
  isUpscale,
  linkedSide,
  longestSideSize,
  orientTarget,
  percentSize,
  pxToUnit,
  roundDim,
  unitToPx,
  type Anchor,
  type Unit,
} from "./geometry.ts";

export type ResizeMode = "exact" | "percent" | "longest" | "box";
export type FitMode = "stretch" | "cover" | "contain";
export type BgMode = "color" | "transparent" | "blur";

export type ResizeSettings = {
  mode: ResizeMode;
  w: number | "";
  h: number | "";
  unit: Unit;
  dpi: number | "";
  lockAspect: boolean;
  /** Which side the person typed last; it drives the other when the aspect is locked. */
  driver: "w" | "h";
  percent: number | "";
  longest: number | "";
  fit: FitMode;
  anchor: Anchor;
  bg: BgMode;
  bgColor: string;
  swapPortrait: boolean;
  method: "lanczos" | "bilinear" | "nearest";
  sharpen: number;
  format: "same" | "image/jpeg" | "image/png" | "image/webp";
  quality: number;
};

export const RESIZE_DEFAULTS: ResizeSettings = {
  mode: "exact",
  w: 1080,
  h: 1080,
  unit: "px",
  dpi: 72,
  lockAspect: true,
  driver: "w",
  percent: 50,
  longest: 1920,
  fit: "cover",
  anchor: "mc",
  bg: "color",
  bgColor: "#ffffff",
  swapPortrait: true,
  method: "lanczos",
  sharpen: 0,
  format: "same",
  quality: 0.9,
};

export const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: "1080 × 1080", w: 1080, h: 1080 },
  { label: "1080 × 1350", w: 1080, h: 1350 },
  { label: "1920 × 1080", w: 1920, h: 1080 },
  { label: "1280 × 720", w: 1280, h: 720 },
  { label: "800 × 600", w: 800, h: 600 },
  { label: "600 × 600", w: 600, h: 600 },
  { label: "3840 × 2160", w: 3840, h: 2160 },
];

export type ResizePlan = {
  ok: boolean;
  error: string | null;
  w: number;
  h: number;
  /** Fit mode that applies (stretch when the aspect is kept). */
  fit: FitMode;
  upscale: boolean;
  dpi: number;
};

function num(v: number | ""): number {
  return v === "" ? NaN : Number(v);
}

/** Output size for one source image (original width and height in pixels). */
export function planResize(s: ResizeSettings, srcW: number, srcH: number): ResizePlan {
  const dpi = Number.isFinite(num(s.dpi)) && num(s.dpi) > 0 ? num(s.dpi) : defaultDpi(s.unit);
  const fail = (error: string): ResizePlan => ({ ok: false, error, w: 0, h: 0, fit: "stretch", upscale: false, dpi });
  if (!(srcW > 0 && srcH > 0)) return fail("Add an image first.");
  if (s.unit !== "px" && !(dpi >= 1 && dpi <= 2400)) return fail("DPI must be between 1 and 2400.");

  let w: number;
  let h: number;
  let fit: FitMode = "stretch";

  if (s.mode === "percent") {
    const p = num(s.percent);
    if (!Number.isFinite(p) || p < 10 || p > 400) return fail("Percentage must be between 10 and 400.");
    ({ w, h } = percentSize(srcW, srcH, p));
  } else if (s.mode === "longest") {
    const l = num(s.longest);
    if (!Number.isFinite(l) || l < 1) return fail("Enter the longest side in pixels (at least 1).");
    ({ w, h } = longestSideSize(srcW, srcH, Math.round(l)));
  } else {
    const wv = num(s.w);
    const hv = num(s.h);
    const wPx = unitToPx(wv, s.unit, dpi);
    const hPx = unitToPx(hv, s.unit, dpi);
    if (s.mode === "box") {
      if (!(wPx >= 1 && hPx >= 1)) return fail("Enter a width and height of at least 1 pixel.");
      ({ w, h } = fitInsideBox(srcW, srcH, wPx, hPx));
    } else if (s.lockAspect) {
      if (s.driver === "w") {
        if (!(wPx >= 1)) return fail("Enter a width of at least 1 pixel.");
        w = roundDim(wPx);
        h = linkedSide("w", w, srcW, srcH);
      } else {
        if (!(hPx >= 1)) return fail("Enter a height of at least 1 pixel.");
        h = roundDim(hPx);
        w = linkedSide("h", h, srcW, srcH);
      }
    } else {
      if (!(wPx >= 1 && hPx >= 1)) return fail("Enter a width and height of at least 1 pixel.");
      w = roundDim(wPx);
      h = roundDim(hPx);
      if (s.swapPortrait) ({ w, h } = orientTarget(srcW, srcH, w, h));
      fit = s.fit;
    }
  }
  const error = checkOutputSize(w, h);
  if (error) return fail(error);
  return { ok: true, error: null, w, h, fit, upscale: isUpscale(srcW, srcH, w, h, fit), dpi };
}

/** Print size of the output in the chosen unit (for display). */
export function printSize(w: number, h: number, unit: Unit, dpi: number): string {
  if (unit === "px") return `${w} × ${h} px`;
  const f = (px: number) => pxToUnit(px, unit, dpi).toFixed(unit === "in" ? 2 : 1);
  return `${f(w)} × ${f(h)} ${unit} at ${dpi} DPI`;
}

// -------------------------------------------------------------- share links

const KEYS: (keyof ResizeSettings)[] = ["mode", "w", "h", "unit", "dpi", "lockAspect", "driver", "percent", "longest", "fit", "anchor", "bg", "bgColor", "swapPortrait", "method", "sharpen", "format", "quality"];

export function settingsToParams(s: ResizeSettings): URLSearchParams {
  const p = new URLSearchParams();
  for (const k of KEYS) if (s[k] !== RESIZE_DEFAULTS[k]) p.set(k, String(s[k]));
  return p;
}

/** Reads settings from URL parameters; unknown or invalid values are ignored. */
export function paramsToSettings(p: URLSearchParams, base: ResizeSettings = RESIZE_DEFAULTS): ResizeSettings {
  const out: Record<string, unknown> = { ...base };
  const oneOf = <T extends string>(v: string | null, allowed: readonly T[]): T | null => (v !== null && (allowed as readonly string[]).includes(v) ? (v as T) : null);
  const number = (v: string | null): number | null => (v !== null && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
  const set = (k: keyof ResizeSettings, v: unknown) => {
    if (v !== null) out[k] = v;
  };
  set("mode", oneOf(p.get("mode"), ["exact", "percent", "longest", "box"] as const));
  set("unit", oneOf(p.get("unit"), ["px", "cm", "mm", "in"] as const));
  set("fit", oneOf(p.get("fit"), ["stretch", "cover", "contain"] as const));
  set("anchor", oneOf(p.get("anchor"), ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as const));
  set("bg", oneOf(p.get("bg"), ["color", "transparent", "blur"] as const));
  set("driver", oneOf(p.get("driver"), ["w", "h"] as const));
  set("method", oneOf(p.get("method"), ["lanczos", "bilinear", "nearest"] as const));
  set("format", oneOf(p.get("format"), ["same", "image/jpeg", "image/png", "image/webp"] as const));
  for (const k of ["w", "h", "dpi", "percent", "longest", "sharpen"] as const) set(k, number(p.get(k)));
  const q = number(p.get("quality"));
  if (q !== null && q >= 0.4 && q <= 1) out.quality = q;
  const bc = p.get("bgColor");
  if (bc && /^#[0-9a-f]{6}$/i.test(bc)) out.bgColor = bc;
  for (const k of ["lockAspect", "swapPortrait"] as const) {
    const v = p.get(k);
    if (v === "true" || v === "false") out[k] = v === "true";
  }
  return out as ResizeSettings;
}

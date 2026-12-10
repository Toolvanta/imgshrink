// Passport and ID photo specifications and the head-size solver. Sizes in millimetres. No DOM.
// Rules change: values are typical published requirements; always check the official source for your document.

import { mmToPx, type Rect } from "./geometry.ts";

export type IdPhotoSpec = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  /** Head height (crown to chin) range in mm. */
  headMinMm: number;
  headMaxMm: number;
  /** Background colour rule. */
  background: string;
  backgroundHex: string;
  /** Required digital size, when the authority sets one. */
  digitalPx?: { w: number; h: number };
  maxKb?: number;
  source: string;
};

// Source URLs: official guidance for each country (checked Dec 2026).
export const ID_SPECS: IdPhotoSpec[] = [
  { id: "us", label: "United States passport / visa (2 × 2 in)", widthMm: 50.8, heightMm: 50.8, headMinMm: 25.4, headMaxMm: 35, background: "Plain white or off-white", backgroundHex: "#ffffff", digitalPx: { w: 600, h: 600 }, maxKb: 240, source: "https://travel.state.gov/content/travel/en/passports/how-apply/photos.html" },
  { id: "uk", label: "United Kingdom passport (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 29, headMaxMm: 34, background: "Plain cream or light grey", backgroundHex: "#efefef", source: "https://www.gov.uk/photos-for-passports" },
  { id: "schengen", label: "Schengen / EU (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 32, headMaxMm: 36, background: "Plain light grey or white", backgroundHex: "#efefef", source: "https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/visa-policy_en" },
  { id: "pk", label: "Pakistan passport / NADRA (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 31, headMaxMm: 36, background: "Plain white", backgroundHex: "#ffffff", source: "https://www.dgip.gov.pk/" },
  { id: "in-passport", label: "India passport (2 × 2 in)", widthMm: 50.8, heightMm: 50.8, headMinMm: 25, headMaxMm: 35, background: "Plain white", backgroundHex: "#ffffff", source: "https://www.passportindia.gov.in/" },
  { id: "in-visa", label: "India visa / e-visa (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 32, headMaxMm: 36, background: "Plain white", backgroundHex: "#ffffff", source: "https://indianvisaonline.gov.in/" },
  { id: "ca", label: "Canada passport (50 × 70 mm)", widthMm: 50, heightMm: 70, headMinMm: 31, headMaxMm: 36, background: "Plain white or light colour", backgroundHex: "#ffffff", source: "https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html" },
  { id: "au", label: "Australia passport (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 32, headMaxMm: 36, background: "Plain light grey or white", backgroundHex: "#efefef", source: "https://www.passports.gov.au/getting-passport-how-it-works/photo-guidelines" },
  { id: "cn", label: "China passport / visa (33 × 48 mm)", widthMm: 33, heightMm: 48, headMinMm: 28, headMaxMm: 33, background: "Plain white", backgroundHex: "#ffffff", source: "https://www.visaforchina.cn/" },
  { id: "sa", label: "Saudi Arabia (40 × 60 mm)", widthMm: 40, heightMm: 60, headMinMm: 32, headMaxMm: 38, background: "Plain white", backgroundHex: "#ffffff", source: "https://visa.mofa.gov.sa/" },
  { id: "ae", label: "United Arab Emirates (43 × 55 mm)", widthMm: 43, heightMm: 55, headMinMm: 32, headMaxMm: 40, background: "Plain white", backgroundHex: "#ffffff", source: "https://icp.gov.ae/" },
  { id: "jp", label: "Japan passport / visa (35 × 45 mm)", widthMm: 35, heightMm: 45, headMinMm: 32, headMaxMm: 36, background: "Plain, no pattern (white or light)", backgroundHex: "#ffffff", source: "https://www.mofa.go.jp/policy/passport/" },
];

export const CUSTOM_SPEC_ID = "custom";

export function customSpec(widthMm: number, heightMm: number): IdPhotoSpec {
  return {
    id: CUSTOM_SPEC_ID,
    label: "Custom size",
    widthMm,
    heightMm,
    headMinMm: heightMm * 0.6,
    headMaxMm: heightMm * 0.8,
    background: "As required by your authority",
    backgroundHex: "#ffffff",
    source: "",
  };
}

/** Problems with a spec table entry (used by tests and the custom size form). */
export function specProblems(s: IdPhotoSpec): string[] {
  const out: string[] = [];
  if (!(s.widthMm > 0 && s.heightMm > 0)) out.push("size must be positive");
  if (!(s.headMinMm > 0 && s.headMinMm < s.headMaxMm)) out.push("head range invalid");
  if (s.headMaxMm >= s.heightMm) out.push("head taller than photo");
  if (!/^#[0-9a-f]{6}$/i.test(s.backgroundHex)) out.push("background colour invalid");
  return out;
}

export function specPixels(spec: IdPhotoSpec, dpi: number): { w: number; h: number } {
  return { w: mmToPx(spec.widthMm, dpi), h: mmToPx(spec.heightMm, dpi) };
}

/** Where the crown should sit: distance from the photo top as a fraction of the photo height. */
export function crownTopFraction(spec: IdPhotoSpec): number {
  const headMid = (spec.headMinMm + spec.headMaxMm) / 2;
  const free = spec.heightMm - headMid;
  return (free * 0.4) / spec.heightMm; // a little more room below the chin for the neck and shoulders
}

export type HeadSolution = {
  /** Output pixels per source pixel. */
  scale: number;
  /** Source rectangle (may extend past the image) to draw into the output. */
  source: Rect;
  /** Head height in the output, mm. */
  headMm: number;
};

/**
 * From the crown and chin positions in the source (pixels) work out the zoom and source window so the head
 * lands in the middle of the allowed range, horizontally centred on `centerX`.
 */
export function solveHead(spec: IdPhotoSpec, crownY: number, chinY: number, centerX: number, outW: number, outH: number): HeadSolution | null {
  const headSrc = chinY - crownY;
  if (!(headSrc > 0) || !(outW > 0) || !(outH > 0)) return null;
  const headMid = (spec.headMinMm + spec.headMaxMm) / 2;
  const headOutPx = (headMid / spec.heightMm) * outH;
  const scale = headOutPx / headSrc;
  const srcW = outW / scale;
  const srcH = outH / scale;
  const top = crownY - (crownTopFraction(spec) * outH) / scale;
  return { scale, source: { x: centerX - srcW / 2, y: top, w: srcW, h: srcH }, headMm: headMid };
}

export type CheckStatus = "pass" | "warn" | "info";
export type CheckItem = { label: string; status: CheckStatus; detail: string };

/** Head size in mm for a crown/chin pair under a given output scale. */
export function headSizeMm(spec: IdPhotoSpec, crownY: number, chinY: number, source: Rect): number {
  const mmPerSrcPx = spec.heightMm / source.h;
  return (chinY - crownY) * mmPerSrcPx;
}

/** Compliance checks that can be measured. Never a guarantee of acceptance. */
export function complianceChecks(
  spec: IdPhotoSpec,
  p: { headMm: number; rollDeg?: number; sourceLongSide: number; requiredPx: number; backgroundSpread?: number; luminanceSpread?: number; centerOffsetMm?: number },
): CheckItem[] {
  const items: CheckItem[] = [];
  const inRange = p.headMm >= spec.headMinMm - 0.3 && p.headMm <= spec.headMaxMm + 0.3;
  items.push({
    label: "Head size",
    status: inRange ? "pass" : "warn",
    detail: `${p.headMm.toFixed(1)} mm (required ${spec.headMinMm.toFixed(0)}–${spec.headMaxMm.toFixed(0)} mm)`,
  });
  if (p.rollDeg !== undefined) {
    items.push({ label: "Eyes level", status: Math.abs(p.rollDeg) < 3 ? "pass" : "warn", detail: `tilt ${p.rollDeg.toFixed(1)}° (keep under 3°)` });
  }
  if (p.centerOffsetMm !== undefined) {
    items.push({ label: "Face centred", status: Math.abs(p.centerOffsetMm) <= spec.widthMm * 0.05 ? "pass" : "warn", detail: `${p.centerOffsetMm.toFixed(1)} mm off centre` });
  }
  items.push({
    label: "Resolution",
    status: p.sourceLongSide >= p.requiredPx ? "pass" : "warn",
    detail: p.sourceLongSide >= p.requiredPx ? "source has enough pixels" : `source is smaller than the ${p.requiredPx} px output; the photo will look soft`,
  });
  if (p.backgroundSpread !== undefined) {
    items.push({ label: "Background uniform", status: p.backgroundSpread < 14 ? "pass" : "warn", detail: p.backgroundSpread < 14 ? "plain background" : "background varies; use the background replace tool" });
  }
  if (p.luminanceSpread !== undefined) {
    items.push({ label: "Even lighting", status: p.luminanceSpread < 60 ? "pass" : "warn", detail: p.luminanceSpread < 60 ? "no strong shadows detected" : "strong light/dark difference across the face area" });
  }
  return items;
}

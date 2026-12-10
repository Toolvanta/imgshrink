"use client";

import { useState } from "react";
import { Slider } from "#shared/ui";
import { FILTER_DEFAULTS, applyAdjustments, type FilterOptions } from "../../lib/pixelOps";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

const PRESETS: { id: string; label: string; values: FilterOptions }[] = [
  { id: "orig", label: "Original", values: FILTER_DEFAULTS },
  { id: "warm", label: "Warm Sun", values: { brightness: 6, contrast: 12, saturation: 18, warmth: 26, sharpen: 12, blur: 0 } },
  { id: "cool", label: "Cool Studio", values: { brightness: 4, contrast: 14, saturation: -8, warmth: -22, sharpen: 16, blur: 0 } },
  { id: "mono", label: "Crisp Mono", values: { brightness: 4, contrast: 28, saturation: -100, warmth: 0, sharpen: 20, blur: 0 } },
  { id: "fade", label: "Film Fade", values: { brightness: 10, contrast: -16, saturation: -15, warmth: 12, sharpen: 0, blur: 0 } },
  { id: "pop", label: "Vivid Pop", values: { brightness: 2, contrast: 22, saturation: 32, warmth: 6, sharpen: 24, blur: 0 } },
];

export function FiltersTool() {
  const [opts, setOpts] = useState<FilterOptions>(FILTER_DEFAULTS);

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const scale = isPreview ? Math.min(1, 900 / Math.max(width, height)) : 1;
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.drawImage(source, 0, 0, cw, ch);
    const img = ctx.getImageData(0, 0, cw, ch);
    const scaledBlur = opts.blur > 0 ? Math.max(1, Math.round(opts.blur * scale)) : 0;
    const next = applyAdjustments(img.data, cw, ch, { ...opts, blur: scaledBlur });
    ctx.putImageData(new ImageData(new Uint8ClampedArray(next), cw, ch), 0, 0);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="filters-and-adjustments"
      defaultMime="image/jpeg"
      showCompare={true}
      suffix="-edited"
      depsKey={JSON.stringify(opts)}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <div style={{ display: "grid", gap: "0.4rem" }}>
            <span className="tk-field-label">Quick looks</span>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="tk-btn tk-btn-ghost"
                  style={{ minHeight: "32px", padding: "0.25rem 0.65rem", fontSize: "0.8125rem" }}
                  onClick={() => setOpts(p.values)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <Slider label="Brightness" min={-80} max={80} value={opts.brightness} onChange={(v) => setOpts((o) => ({ ...o, brightness: v }))} />
          <Slider label="Contrast" min={-80} max={80} value={opts.contrast} onChange={(v) => setOpts((o) => ({ ...o, contrast: v }))} />
          <Slider label="Saturation" min={-100} max={100} value={opts.saturation} onChange={(v) => setOpts((o) => ({ ...o, saturation: v }))} />
          <Slider label="Warmth" min={-80} max={80} value={opts.warmth} onChange={(v) => setOpts((o) => ({ ...o, warmth: v }))} />
          <Slider label="Sharpen" min={0} max={80} value={opts.sharpen} onChange={(v) => setOpts((o) => ({ ...o, sharpen: v }))} />
          <Slider label="Soft blur" unit=" px" min={0} max={10} value={opts.blur} onChange={(v) => setOpts((o) => ({ ...o, blur: v }))} />
        </>
      )}
    />
  );
}

"use client";

import { useState } from "react";
import { Select, Slider } from "#shared/ui";
import { findContentBounds } from "../../lib/pixelOps";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function TrimPngTool() {
  const [mode, setMode] = useState<"alpha" | "nonwhite">("alpha");
  const [tolerance, setTolerance] = useState(14);
  const [marginPx, setMarginPx] = useState(8);

  const renderCanvas = (source: CanvasImageSource, width: number, height: number) => {
    const raw = document.createElement("canvas");
    raw.width = width;
    raw.height = height;
    const rctx = raw.getContext("2d");
    if (!rctx) return raw;
    rctx.drawImage(source, 0, 0);
    const { data } = rctx.getImageData(0, 0, width, height);
    const bounds = findContentBounds(data, width, height, mode, tolerance);
    if (!bounds) return raw;

    const out = document.createElement("canvas");
    out.width = bounds.w + marginPx * 2;
    out.height = bounds.h + marginPx * 2;
    const octx = out.getContext("2d");
    if (!octx) return raw;
    octx.drawImage(raw, bounds.x, bounds.y, bounds.w, bounds.h, marginPx, marginPx, bounds.w, bounds.h);
    return out;
  };

  return (
    <CanvasToolFrame
      toolSlug="trim-transparent-png"
      accept="image/png,image/webp,image/*"
      defaultMime="image/png"
      suffix="-trimmed"
      depsKey={`${mode}|${tolerance}|${marginPx}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Select
            label="Edge detection mode"
            value={mode}
            options={[
              { value: "alpha", label: "Trim transparent alpha borders" },
              { value: "nonwhite", label: "Trim white / near-white paper edges" },
            ]}
            onChange={(v) => setMode(v as "alpha" | "nonwhite")}
          />
          <Slider label="Margin tolerance" min={2} max={60} value={tolerance} onChange={setTolerance} />
          <Slider label="Uniform outer padding" unit=" px" min={0} max={80} value={marginPx} onChange={setMarginPx} />
        </>
      )}
    />
  );
}

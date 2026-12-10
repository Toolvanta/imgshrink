"use client";

import { useState } from "react";
import { Select, Slider } from "#shared/ui";
import { applyGrainAndVignette } from "../../lib/pixelOps";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function GrainVignetteTool() {
  const [grainAmount, setGrainAmount] = useState(24);
  const [grainSize, setGrainSize] = useState(1);
  const [vignetteStrength, setVignetteStrength] = useState(42);
  const [vignetteShape, setVignetteShape] = useState<"radial" | "soft">("radial");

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
    const next = applyGrainAndVignette(img.data, cw, ch, {
      grainAmount,
      grainSize,
      vignetteStrength,
      vignetteShape,
    });
    ctx.putImageData(new ImageData(new Uint8ClampedArray(next), cw, ch), 0, 0);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="grain-and-vignette"
      defaultMime="image/jpeg"
      showCompare={true}
      suffix="-film"
      depsKey={`${grainAmount}|${grainSize}|${vignetteStrength}|${vignetteShape}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Slider label="Film grain amount" unit="%" min={0} max={90} value={grainAmount} onChange={setGrainAmount} />
          <Slider label="Grain texture size" unit=" px" min={1} max={4} value={grainSize} onChange={setGrainSize} />
          <Slider label="Vignette darkening" unit="%" min={0} max={95} value={vignetteStrength} onChange={setVignetteStrength} />
          <Select
            label="Vignette falloff shape"
            value={vignetteShape}
            options={[
              { value: "radial", label: "Circular lens vignette" },
              { value: "soft", label: "Wide edge frame fade" },
            ]}
            onChange={(v) => setVignetteShape(v as "radial" | "soft")}
          />
        </>
      )}
    />
  );
}

"use client";

import { useState } from "react";
import { Slider } from "#shared/ui";
import { denoiseAndSharpen } from "../../lib/pixelOps";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function SharpenDenoiseTool() {
  const [sharpen, setSharpen] = useState(32);
  const [radius, setRadius] = useState(1);
  const [denoise, setDenoise] = useState(18);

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
    const next = denoiseAndSharpen(img.data, cw, ch, { sharpen, radius, denoise });
    ctx.putImageData(new ImageData(new Uint8ClampedArray(next), cw, ch), 0, 0);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="sharpen-and-denoise"
      defaultMime="image/jpeg"
      showCompare={true}
      suffix="-sharp"
      depsKey={`${sharpen}|${radius}|${denoise}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Slider label="Edge sharpen strength" min={0} max={90} value={sharpen} onChange={setSharpen} />
          <Slider label="Sharpen radius" unit=" px" min={1} max={3} value={radius} onChange={setRadius} />
          <Slider label="Grain / ISO denoise" min={0} max={85} value={denoise} onChange={setDenoise} hint="Smooths flat shadow noise before sharpening edges" />
        </>
      )}
    />
  );
}

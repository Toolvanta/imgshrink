"use client";

import { useState } from "react";
import { Slider, Toggle } from "#shared/ui";
import { grayscalePrintRgba } from "../../lib/pixelOps";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function GrayscalePrintTool() {
  const [brightness, setBrightness] = useState(8);
  const [contrast, setContrast] = useState(18);
  const [inkSave, setInkSave] = useState(true);

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const scale = isPreview ? Math.min(1, 1000 / Math.max(width, height)) : 1;
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    ctx.drawImage(source, 0, 0, cw, ch);
    const img = ctx.getImageData(0, 0, cw, ch);
    const next = grayscalePrintRgba(img.data, { brightness, contrast, inkSave });
    ctx.putImageData(new ImageData(new Uint8ClampedArray(next), cw, ch), 0, 0);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="grayscale-for-printing"
      defaultMime="image/jpeg"
      showCompare={true}
      suffix="-print-bw"
      depsKey={`${brightness}|${contrast}|${inkSave}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Toggle
            label="Ink-saver mode (brightens dark midtones & grey paper)"
            checked={inkSave}
            onChange={setInkSave}
          />
          <Slider label="Paper brightness" min={-40} max={60} value={brightness} onChange={setBrightness} />
          <Slider label="Text / line contrast" min={-30} max={70} value={contrast} onChange={setContrast} />
        </>
      )}
    />
  );
}

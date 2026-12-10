"use client";

import { useState } from "react";
import { Field, Select, Slider } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type PadMode = "blur" | "solid" | "transparent";

export function MakeSquareTool() {
  const [padMode, setPadMode] = useState<PadMode>("blur");
  const [targetSide, setTargetSide] = useState("auto");
  const [fillColor, setFillColor] = useState("#ffffff");
  const [marginPct, setMarginPct] = useState(0);

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const rawSide = targetSide === "auto" ? Math.max(width, height) : Number(targetSide) || 1080;
    const scale = isPreview ? Math.min(1, 900 / rawSide) : 1;
    const side = Math.max(16, Math.round(rawSide * scale));

    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    if (padMode === "solid") {
      ctx.fillStyle = fillColor;
      ctx.fillRect(0, 0, side, side);
    } else if (padMode === "blur") {
      ctx.save();
      ctx.filter = `blur(${Math.max(12, Math.round(side * 0.03))}px) brightness(0.92)`;
      const coverScale = Math.max(side / width, side / height) * 1.08;
      const bw = width * coverScale;
      const bh = height * coverScale;
      ctx.drawImage(source, (side - bw) / 2, (side - bh) / 2, bw, bh);
      ctx.restore();
    }

    const inset = side * (marginPct / 100);
    const box = Math.max(1, side - inset * 2);
    const fitScale = Math.min(box / width, box / height);
    const dw = width * fitScale;
    const dh = height * fitScale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, (side - dw) / 2, (side - dh) / 2, dw, dh);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="make-image-square"
      defaultMime={padMode === "transparent" ? "image/png" : "image/jpeg"}
      suffix="-square"
      depsKey={`${padMode}|${targetSide}|${fillColor}|${marginPct}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Select
            label="Padding style"
            value={padMode}
            options={[
              { value: "blur", label: "Blurred background photo" },
              { value: "solid", label: "Solid background color" },
              { value: "transparent", label: "Transparent PNG margins" },
            ]}
            onChange={(v) => setPadMode(v as PadMode)}
          />
          <Select
            label="Output square resolution"
            value={targetSide}
            options={[
              { value: "auto", label: "Match longest side (full resolution)" },
              { value: "1080", label: "1080 x 1080 px (Instagram square)" },
              { value: "1200", label: "1200 x 1200 px (Marketplace)" },
              { value: "1600", label: "1600 x 1600 px (High-res store)" },
            ]}
            onChange={setTargetSide}
          />
          {padMode === "solid" && (
            <Field label="Padding color">
              <input type="color" value={fillColor} onChange={(e) => setFillColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
            </Field>
          )}
          <Slider label="Outer breathing margin" unit="%" min={0} max={18} value={marginPct} onChange={setMarginPct} />
        </>
      )}
    />
  );
}

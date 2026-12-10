"use client";

import { useState } from "react";
import { Select } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function HeicToJpgTool() {
  const [fillBg, setFillBg] = useState("#ffffff");

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const scale = isPreview ? Math.min(1, 1200 / Math.max(width, height)) : 1;
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    ctx.fillStyle = fillBg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(source, 0, 0, cw, ch);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="heic-to-jpg"
      accept=".heic,.heif,image/heic,image/heif,image/*"
      defaultMime="image/jpeg"
      defaultQuality={92}
      dropLabel="Drop iPhone .HEIC / .HEIF photos here"
      dropHint="First HEIC file loads our offline MIT WASM decoder on-demand. Zero server uploads."
      actionLabel="Convert to JPG / PNG / WebP"
      depsKey={fillBg}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Select
            label="Flat background (for transparency)"
            value={fillBg}
            options={[
              { value: "#ffffff", label: "Pure white (#ffffff)" },
              { value: "#000000", label: "Black (#000000)" },
            ]}
            onChange={setFillBg}
          />
          <p className="tk-muted" style={{ margin: 0, fontSize: "0.8125rem" }}>
            Privacy note: HEIC/HEIF decoding happens completely on your device via lazy WASM (`heic-to`), loaded only
            when you drop a HEIC image.
          </p>
        </>
      )}
    />
  );
}

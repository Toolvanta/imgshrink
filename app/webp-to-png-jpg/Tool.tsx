"use client";

import { useState } from "react";
import { Field } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function WebpConverterTool() {
  const [bgHex, setBgHex] = useState("#ffffff");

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
    ctx.drawImage(source, 0, 0, cw, ch);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="webp-to-png-jpg"
      accept=".webp,image/webp,image/*,.avif,.heic,.heif"
      defaultMime="image/png"
      defaultQuality={92}
      dropLabel="Drop .webp files here to save as PNG or JPG"
      dropHint="Keeps transparency in PNG or flattens onto a clean color for JPG."
      actionLabel="Convert WebP batch"
      depsKey={bgHex}
      renderToCanvas={renderCanvas}
      controls={() => (
        <Field label="Background fill when saving JPG" hint="PNG keeps transparent pixels intact">
          <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} style={{ width: "100%", height: "38px" }} />
        </Field>
      )}
    />
  );
}

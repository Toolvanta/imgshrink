"use client";

import { useEffect, useState } from "react";
import { Field } from "#shared/ui";
import { canvasSupportsMime } from "../../lib/universalDecode";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function AvifConverterTool() {
  const [fillBg, setFillBg] = useState("#ffffff");
  const [avifOutOk, setAvifOutOk] = useState<boolean | null>(null);

  useEffect(() => {
    void canvasSupportsMime("image/avif").then(setAvifOutOk);
  }, []);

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
      toolSlug="avif-converter"
      accept=".avif,image/avif,image/*,.webp,.heic,.heif"
      defaultMime="image/jpeg"
      defaultQuality={90}
      dropLabel="Drop AVIF photos to convert, or drop JPG/PNG/WebP"
      dropHint="Decodes AVIF locally to JPG, PNG, WebP (and encodes AVIF when supported by your browser)."
      actionLabel="Convert AVIF batch"
      depsKey={fillBg}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Field label="Opaque background color (for JPG output)">
            <input type="color" value={fillBg} onChange={(e) => setFillBg(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
          {avifOutOk !== null && (
            <p className="tk-muted" style={{ margin: 0, fontSize: "0.8125rem" }}>
              Browser status: {avifOutOk ? "AVIF decoding & AVIF encoding are both supported here." : "AVIF decoding works cleanly here; export to WebP, PNG, or JPG (this browser does not expose native canvas AVIF encoding)."}
            </p>
          )}
        </>
      )}
    />
  );
}

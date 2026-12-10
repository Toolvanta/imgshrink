"use client";

import { useState } from "react";
import { Field, Slider, Toggle } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

export function BordersTool() {
  const [borderPx, setBorderPx] = useState(36);
  const [radiusPct, setRadiusPct] = useState(8);
  const [borderColor, setBorderColor] = useState("#fffdf7");
  const [transparentOuter, setTransparentOuter] = useState(false);
  const [polaroidCaption, setPolaroidCaption] = useState("");
  const [shadow, setShadow] = useState(false);

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const scale = isPreview ? Math.min(1, 1100 / Math.max(width, height)) : 1;
    const iw = Math.max(1, Math.round(width * scale));
    const ih = Math.max(1, Math.round(height * scale));
    const pad = Math.round(borderPx * scale);
    const extraBottom = polaroidCaption.trim() ? Math.max(44, Math.round(pad * 2.2)) : 0;

    const cw = iw + pad * 2;
    const ch = ih + pad * 2 + extraBottom;
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    if (!transparentOuter) {
      ctx.fillStyle = borderColor;
      ctx.fillRect(0, 0, cw, ch);
    }

    const minDim = Math.min(iw, ih);
    const cornerRad = Math.round((radiusPct / 100) * (minDim / 2));

    ctx.save();
    if (shadow && pad > 8) {
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = Math.max(6, pad * 0.45);
      ctx.shadowOffsetY = Math.max(3, pad * 0.18);
    }
    ctx.beginPath();
    ctx.roundRect(pad, pad, iw, ih, cornerRad);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, iw, ih, cornerRad);
    ctx.clip();
    ctx.drawImage(source, pad, pad, iw, ih);
    ctx.restore();

    if (polaroidCaption.trim() && extraBottom > 0) {
      const fontPx = Math.max(14, Math.round(extraBottom * 0.36));
      ctx.fillStyle = "#222222";
      ctx.font = `600 ${fontPx}px Onest, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(polaroidCaption.trim(), cw / 2, pad + ih + extraBottom / 2 + pad * 0.15);
    }

    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="borders-and-rounded-corners"
      defaultMime="image/png"
      suffix="-framed"
      depsKey={`${borderPx}|${radiusPct}|${borderColor}|${transparentOuter}|${polaroidCaption}|${shadow}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Slider label="Frame border" unit=" px" min={0} max={180} value={borderPx} onChange={setBorderPx} />
          <Slider label="Corner radius" unit="%" min={0} max={100} value={radiusPct} onChange={setRadiusPct} hint="100% turns square photos into circles/pills" />
          <Toggle label="Transparent outer area (PNG/WebP)" checked={transparentOuter} onChange={setTransparentOuter} />
          {!transparentOuter && (
            <Field label="Border color">
              <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
            </Field>
          )}
          <Toggle label="Soft drop shadow" checked={shadow} onChange={setShadow} />
          <Field label="Optional Polaroid bottom caption">
            <input type="text" value={polaroidCaption} onChange={(e) => setPolaroidCaption(e.target.value)} placeholder="Leave blank for clean 4-side border" />
          </Field>
        </>
      )}
    />
  );
}

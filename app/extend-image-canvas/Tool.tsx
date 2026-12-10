"use client";

import { useState } from "react";
import { Field, Select } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type ExtBg = "solid" | "blur" | "transparent";

export function ExtendCanvasTool() {
  const [topPx, setTopPx] = useState(80);
  const [rightPx, setRightPx] = useState(0);
  const [bottomPx, setBottomPx] = useState(80);
  const [leftPx, setLeftPx] = useState(0);
  const [bgMode, setBgMode] = useState<ExtBg>("solid");
  const [bgColor, setBgColor] = useState("#ffffff");

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const rawW = width + leftPx + rightPx;
    const rawH = height + topPx + bottomPx;
    const scale = isPreview ? Math.min(1, 1100 / Math.max(rawW, rawH)) : 1;
    const cw = Math.max(1, Math.round(rawW * scale));
    const ch = Math.max(1, Math.round(rawH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    if (bgMode === "solid") {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, cw, ch);
    } else if (bgMode === "blur") {
      ctx.save();
      ctx.filter = `blur(${Math.max(12, Math.round(cw * 0.025))}px)`;
      const cs = Math.max(cw / width, ch / height) * 1.1;
      const bw = width * cs;
      const bh = height * cs;
      ctx.drawImage(source, (cw - bw) / 2, (ch - bh) / 2, bw, bh);
      ctx.restore();
    }

    ctx.drawImage(
      source,
      Math.round(leftPx * scale),
      Math.round(topPx * scale),
      Math.round(width * scale),
      Math.round(height * scale),
    );
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="extend-image-canvas"
      defaultMime={bgMode === "transparent" ? "image/png" : "image/jpeg"}
      suffix="-extended"
      depsKey={`${topPx}|${rightPx}|${bottomPx}|${leftPx}|${bgMode}|${bgColor}`}
      renderToCanvas={renderCanvas}
      controls={({ previewWidth, previewHeight }) => (
        <>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="tk-btn tk-btn-ghost"
              style={{ minHeight: "32px", fontSize: "0.8rem" }}
              onClick={() => {
                setTopPx(80);
                setRightPx(80);
                setBottomPx(80);
                setLeftPx(80);
              }}
            >
              Even 80px frame
            </button>
            {previewWidth > 0 && previewHeight > 0 && (
              <button
                type="button"
                className="tk-btn tk-btn-ghost"
                style={{ minHeight: "32px", fontSize: "0.8rem" }}
                onClick={() => {
                  const targetW = Math.max(previewWidth, Math.round((previewHeight * 16) / 9));
                  const padX = Math.max(0, Math.round((targetW - previewWidth) / 2));
                  setLeftPx(padX);
                  setRightPx(padX);
                  setTopPx(0);
                  setBottomPx(0);
                }}
              >
                Pad to 16:9 wide
              </button>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
            <Field label="Top (px)">
              <input type="number" min={0} max={2000} value={topPx} onChange={(e) => setTopPx(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label="Right (px)">
              <input type="number" min={0} max={2000} value={rightPx} onChange={(e) => setRightPx(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label="Bottom (px)">
              <input type="number" min={0} max={2000} value={bottomPx} onChange={(e) => setBottomPx(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label="Left (px)">
              <input type="number" min={0} max={2000} value={leftPx} onChange={(e) => setLeftPx(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
          </div>
          <Select
            label="Extended area fill"
            value={bgMode}
            options={[
              { value: "solid", label: "Solid color fill" },
              { value: "blur", label: "Soft blurred extension" },
              { value: "transparent", label: "Transparent canvas (PNG/WebP)" },
            ]}
            onChange={(v) => setBgMode(v as ExtBg)}
          />
          {bgMode === "solid" && (
            <Field label="Canvas color">
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
            </Field>
          )}
        </>
      )}
    />
  );
}

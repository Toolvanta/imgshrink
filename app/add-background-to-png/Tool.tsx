"use client";

import { useState } from "react";
import { Field, Select, Slider } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type BgMode = "solid" | "gradient" | "image";

export function AddBackgroundPngTool() {
  const [mode, setMode] = useState<BgMode>("solid");
  const [colorA, setColorA] = useState("#fffbf3");
  const [colorB, setColorB] = useState("#ffb020");
  const [angle, setAngle] = useState(135);
  const [padPct, setPadPct] = useState(6);
  const [bgImgUrl, setBgImgUrl] = useState("");
  const [bgImgName, setBgImgName] = useState("");

  const renderCanvas = async (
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

    if (mode === "image" && bgImgUrl) {
      const bgImg = await new Promise<HTMLImageElement | null>((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = bgImgUrl;
      });
      if (bgImg) {
        const s = Math.max(cw / bgImg.naturalWidth, ch / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * s;
        const dh = bgImg.naturalHeight * s;
        ctx.drawImage(bgImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = colorA;
        ctx.fillRect(0, 0, cw, ch);
      }
    } else if (mode === "gradient") {
      const rad = (angle * Math.PI) / 180;
      const dx = Math.cos(rad) * (cw / 2);
      const dy = Math.sin(rad) * (ch / 2);
      const grad = ctx.createLinearGradient(cw / 2 - dx, ch / 2 - dy, cw / 2 + dx, ch / 2 + dy);
      grad.addColorStop(0, colorA);
      grad.addColorStop(1, colorB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      ctx.fillStyle = colorA;
      ctx.fillRect(0, 0, cw, ch);
    }

    const insetX = cw * (padPct / 100);
    const insetY = ch * (padPct / 100);
    const availW = Math.max(1, cw - insetX * 2);
    const availH = Math.max(1, ch - insetY * 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, insetX, insetY, availW, availH);
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="add-background-to-png"
      accept="image/png,image/webp,image/x-icon,image/*"
      defaultMime="image/png"
      suffix="-bg"
      depsKey={`${mode}|${colorA}|${colorB}|${angle}|${padPct}|${bgImgUrl}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Select
            label="Backdrop type"
            value={mode}
            options={[
              { value: "solid", label: "Solid color" },
              { value: "gradient", label: "Two-color linear gradient" },
              { value: "image", label: "Custom backdrop image" },
            ]}
            onChange={(v) => setMode(v as BgMode)}
          />
          {mode !== "image" && (
            <Field label={mode === "gradient" ? "Gradient start color" : "Background color"}>
              <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} style={{ width: "100%", height: "38px" }} />
            </Field>
          )}
          {mode === "gradient" && (
            <>
              <Field label="Gradient end color">
                <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} style={{ width: "100%", height: "38px" }} />
              </Field>
              <Slider label="Gradient angle" unit=" deg" min={0} max={360} value={angle} onChange={setAngle} />
            </>
          )}
          {mode === "image" && (
            <Field label="Pick background image" hint={bgImgName || "Cover-cropped cleanly behind transparent pixels"}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (bgImgUrl) URL.revokeObjectURL(bgImgUrl);
                  setBgImgUrl(URL.createObjectURL(f));
                  setBgImgName(f.name);
                }}
              />
            </Field>
          )}
          <Slider label="Inner breathing margin" unit="%" min={0} max={25} value={padPct} onChange={setPadPct} />
        </>
      )}
    />
  );
}

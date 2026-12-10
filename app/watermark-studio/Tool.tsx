"use client";

import { useState } from "react";
import { Field, Select, Slider, Toggle } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type Placement = "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center" | "tile";

export function WatermarkTool() {
  const [text, setText] = useState("© Image Studio");
  const [dir, setDir] = useState<"auto" | "ltr" | "rtl">("auto");
  const [placement, setPlacement] = useState<Placement>("bottom-right");
  const [sizePct, setSizePct] = useState(5);
  const [opacity, setOpacity] = useState(55);
  const [angle, setAngle] = useState(-30);
  const [spacing, setSpacing] = useState(220);
  const [color, setColor] = useState("#ffffff");
  const [backdrop, setBackdrop] = useState(true);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoName, setLogoName] = useState("");
  const [logoScale, setLogoScale] = useState(18);

  const onPickLogo = (file: File | undefined) => {
    if (!file) return;
    if (logoUrl) URL.revokeObjectURL(logoUrl);
    setLogoUrl(URL.createObjectURL(file));
    setLogoName(file.name);
  };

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

    ctx.drawImage(source, 0, 0, cw, ch);

    let logoImg: HTMLImageElement | null = null;
    if (logoUrl) {
      logoImg = await new Promise<HTMLImageElement | null>((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = logoUrl;
      });
    }

    const baseSide = Math.min(cw, ch);
    const fontPx = Math.max(12, Math.round((sizePct / 100) * baseSide));
    const pad = Math.max(12, Math.round(fontPx * 0.7));

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity / 100));
    ctx.font = `700 ${fontPx}px Onest, system-ui, sans-serif`;
    if (dir !== "auto") {
      ctx.direction = dir;
    }

    const drawStamp = (cx: number, cy: number, align: CanvasTextAlign, baseline: CanvasTextBaseline) => {
      if (logoImg) {
        const targetW = Math.max(24, (logoScale / 100) * baseSide);
        const ratio = logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth);
        const targetH = targetW * ratio;
        let dx = cx;
        let dy = cy;
        if (align === "right") dx = cx - targetW;
        else if (align === "center") dx = cx - targetW / 2;
        if (baseline === "bottom") dy = cy - targetH;
        else if (baseline === "middle") dy = cy - targetH / 2;
        ctx.drawImage(logoImg, dx, dy, targetW, targetH);
      }
      if (text.trim()) {
        ctx.textAlign = align;
        ctx.textBaseline = baseline;
        const m = ctx.measureText(text);
        const tw = m.width;
        const th = fontPx * 1.15;
        if (backdrop) {
          let bx = cx;
          let by = cy;
          if (align === "right") bx = cx - tw - 12;
          else if (align === "center") bx = cx - tw / 2 - 6;
          else bx = cx - 6;
          if (baseline === "bottom") by = cy - th;
          else if (baseline === "middle") by = cy - th / 2;
          ctx.fillStyle = "rgba(15, 15, 15, 0.55)";
          ctx.fillRect(bx, by, tw + 12, th);
        } else {
          ctx.lineWidth = Math.max(2, fontPx * 0.08);
          ctx.strokeStyle = "rgba(0,0,0,0.45)";
          ctx.strokeText(text, cx, cy);
        }
        ctx.fillStyle = color;
        ctx.fillText(text, cx, cy);
      }
    };

    if (placement === "tile") {
      const step = Math.max(90, Math.round(spacing * scale));
      const rad = (angle * Math.PI) / 180;
      const diag = Math.hypot(cw, ch);
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate(rad);
      for (let y = -diag; y <= diag; y += step) {
        for (let x = -diag; x <= diag; x += step * 1.35) {
          drawStamp(x, y, "center", "middle");
        }
      }
    } else if (placement === "bottom-right") {
      drawStamp(cw - pad, ch - pad, "right", "bottom");
    } else if (placement === "bottom-left") {
      drawStamp(pad, ch - pad, "left", "bottom");
    } else if (placement === "top-right") {
      drawStamp(cw - pad, pad, "right", "top");
    } else if (placement === "top-left") {
      drawStamp(pad, pad, "left", "top");
    } else {
      drawStamp(cw / 2, ch / 2, "center", "middle");
    }

    ctx.restore();
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="watermark-studio"
      defaultMime="image/jpeg"
      suffix="-watermarked"
      depsKey={`${text}|${dir}|${placement}|${sizePct}|${opacity}|${angle}|${spacing}|${color}|${backdrop}|${logoUrl}|${logoScale}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Field label="Watermark text">
            <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your brand or handle" />
          </Field>
          <Select
            label="Placement"
            value={placement}
            options={[
              { value: "bottom-right", label: "Bottom right corner" },
              { value: "bottom-left", label: "Bottom left corner" },
              { value: "top-right", label: "Top right corner" },
              { value: "top-left", label: "Top left corner" },
              { value: "center", label: "Centered stamp" },
              { value: "tile", label: "Tiled diagonal repeat" },
            ]}
            onChange={(v) => setPlacement(v as Placement)}
          />
          <Select
            label="Text direction"
            value={dir}
            options={[
              { value: "auto", label: "Auto" },
              { value: "ltr", label: "Left-to-right (LTR)" },
              { value: "rtl", label: "Right-to-left (Urdu / Arabic)" },
            ]}
            onChange={(v) => setDir(v as "auto" | "ltr" | "rtl")}
          />
          <Slider label="Text size" unit="%" min={2} max={14} value={sizePct} onChange={setSizePct} />
          <Slider label="Opacity" unit="%" min={10} max={100} value={opacity} onChange={setOpacity} />
          {placement === "tile" && (
            <>
              <Slider label="Tile angle" unit=" deg" min={-60} max={60} value={angle} onChange={setAngle} />
              <Slider label="Tile spacing" unit=" px" min={120} max={460} value={spacing} onChange={setSpacing} />
            </>
          )}
          <Field label="Text color">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
          <Toggle label="Contrast badge behind text" checked={backdrop} onChange={setBackdrop} />
          <Field label="Optional PNG/SVG logo overlay" hint={logoName ? `Loaded: ${logoName}` : "Draws alongside or instead of text"}>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input type="file" accept="image/png,image/webp,image/svg+xml" onChange={(e) => onPickLogo(e.target.files?.[0])} />
              {logoUrl && (
                <button
                  type="button"
                  className="tk-btn tk-btn-ghost"
                  style={{ minHeight: "32px", fontSize: "0.8rem" }}
                  onClick={() => {
                    URL.revokeObjectURL(logoUrl);
                    setLogoUrl("");
                    setLogoName("");
                  }}
                >
                  Remove logo
                </button>
              )}
            </div>
          </Field>
          {logoUrl && <Slider label="Logo width" unit="%" min={6} max={45} value={logoScale} onChange={setLogoScale} />}
        </>
      )}
    />
  );
}

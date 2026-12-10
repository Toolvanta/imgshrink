"use client";

import { useState } from "react";
import { Field, Select, Slider, Toggle } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type Band = "top" | "center" | "lower-third" | "bottom";
type Align = "left" | "center" | "right";
type FontChoice = "onest" | "bricolage" | "serif" | "mono";

const FONT_STACK: Record<FontChoice, string> = {
  onest: "Onest, system-ui, sans-serif",
  bricolage: "'Bricolage Grotesque', Onest, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, Consolas, monospace",
};

export function AddTextTool() {
  const [caption, setCaption] = useState("Summer Field Notes\nKarachi Studio");
  const [band, setBand] = useState<Band>("bottom");
  const [align, setAlign] = useState<Align>("center");
  const [dir, setDir] = useState<"auto" | "ltr" | "rtl">("auto");
  const [font, setFont] = useState<FontChoice>("bricolage");
  const [sizePct, setSizePct] = useState(6);
  const [color, setColor] = useState("#ffffff");
  const [stroke, setStroke] = useState(true);
  const [badge, setBadge] = useState(true);
  const [badgeColor, setBadgeColor] = useState("#15120d");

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

    const lines = caption.split(/\r?\n/).filter((l) => l.length > 0);
    if (!lines.length) return canvas;

    const fontPx = Math.max(14, Math.round((sizePct / 100) * Math.min(cw, ch)));
    const lineHeight = fontPx * 1.28;
    const padX = Math.max(16, Math.round(cw * 0.05));
    const padY = Math.max(18, Math.round(ch * 0.05));

    ctx.save();
    ctx.font = `700 ${fontPx}px ${FONT_STACK[font]}`;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    if (dir !== "auto") ctx.direction = dir;

    const maxLineW = lines.reduce((m, line) => Math.max(m, ctx.measureText(line).width), 0);
    const blockH = lines.length * lineHeight;

    let anchorX = cw / 2;
    if (align === "left") anchorX = padX;
    else if (align === "right") anchorX = cw - padX;

    let startY = ch - padY - blockH;
    if (band === "top") startY = padY;
    else if (band === "center") startY = (ch - blockH) / 2;
    else if (band === "lower-third") startY = ch * 0.72 - blockH / 2;

    if (badge) {
      const boxPadX = Math.round(fontPx * 0.55);
      const boxPadY = Math.round(fontPx * 0.35);
      let bx = anchorX - maxLineW / 2 - boxPadX;
      if (align === "left") bx = anchorX - boxPadX;
      else if (align === "right") bx = anchorX - maxLineW - boxPadX;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      const rx = bx;
      const ry = startY - boxPadY;
      const rw = maxLineW + boxPadX * 2;
      const rh = blockH + boxPadY * 2;
      const rad = Math.min(16, rh / 3);
      ctx.roundRect(rx, ry, rw, rh, rad);
      ctx.fill();
      ctx.restore();
    }

    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      if (stroke) {
        ctx.lineWidth = Math.max(2, fontPx * 0.09);
        ctx.strokeStyle = "rgba(0,0,0,0.65)";
        ctx.strokeText(line, anchorX, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(line, anchorX, y);
    });

    ctx.restore();
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="add-text-to-image"
      defaultMime="image/jpeg"
      suffix="-captioned"
      depsKey={`${caption}|${band}|${align}|${dir}|${font}|${sizePct}|${color}|${stroke}|${badge}|${badgeColor}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Field label="Text overlay (multiple lines supported)">
            <textarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} />
          </Field>
          <Select
            label="Vertical placement"
            value={band}
            options={[
              { value: "top", label: "Top" },
              { value: "center", label: "Center" },
              { value: "lower-third", label: "Lower third" },
              { value: "bottom", label: "Bottom" },
            ]}
            onChange={(v) => setBand(v as Band)}
          />
          <Select
            label="Horizontal alignment"
            value={align}
            options={[
              { value: "left", label: "Left" },
              { value: "center", label: "Center" },
              { value: "right", label: "Right" },
            ]}
            onChange={(v) => setAlign(v as Align)}
          />
          <Select
            label="Script direction"
            value={dir}
            options={[
              { value: "auto", label: "Auto" },
              { value: "ltr", label: "Left-to-right (LTR)" },
              { value: "rtl", label: "Right-to-left (RTL / Urdu / Arabic)" },
            ]}
            onChange={(v) => setDir(v as "auto" | "ltr" | "rtl")}
          />
          <Select
            label="Font style"
            value={font}
            options={[
              { value: "bricolage", label: "Display Grotesk" },
              { value: "onest", label: "Clean UI Sans" },
              { value: "serif", label: "Editorial Serif" },
              { value: "mono", label: "Monospace Stamp" },
            ]}
            onChange={(v) => setFont(v as FontChoice)}
          />
          <Slider label="Font size" unit="%" min={3} max={15} value={sizePct} onChange={setSizePct} />
          <Field label="Text color">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
          <Toggle label="Dark outline stroke" checked={stroke} onChange={setStroke} />
          <Toggle label="Rounded backdrop plate" checked={badge} onChange={setBadge} />
          {badge && (
            <Field label="Backdrop color">
              <input type="color" value={badgeColor} onChange={(e) => setBadgeColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
            </Field>
          )}
        </>
      )}
    />
  );
}

"use client";

import { useState } from "react";
import { Field, Select, Slider } from "#shared/ui";
import { CanvasToolFrame } from "../_components/CanvasToolFrame";

type GridStyle = "thirds" | "phi" | "diagonal" | "triangle" | "grid4" | "cross";

export function PhotoGridTool() {
  const [grid, setGrid] = useState<GridStyle>("thirds");
  const [color, setColor] = useState("#ffb020");
  const [linePx, setLinePx] = useState(2);
  const [opacity, setOpacity] = useState(85);

  const renderCanvas = (
    source: CanvasImageSource,
    width: number,
    height: number,
    _f: File,
    _i: number,
    isPreview: boolean,
  ) => {
    const scale = isPreview ? Math.min(1, 1100 / Math.max(width, height)) : 1;
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.drawImage(source, 0, 0, cw, ch);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, Math.round(linePx * (isPreview ? 1 : Math.max(1, Math.min(width, height) / 900))));
    ctx.globalAlpha = opacity / 100;

    const line = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    if (grid === "thirds") {
      line(cw / 3, 0, cw / 3, ch);
      line((cw * 2) / 3, 0, (cw * 2) / 3, ch);
      line(0, ch / 3, cw, ch / 3);
      line(0, (ch * 2) / 3, cw, (ch * 2) / 3);
    } else if (grid === "phi") {
      const a = 0.381966;
      const b = 1 - a;
      line(cw * a, 0, cw * a, ch);
      line(cw * b, 0, cw * b, ch);
      line(0, ch * a, cw, ch * a);
      line(0, ch * b, cw, ch * b);
    } else if (grid === "diagonal") {
      line(0, 0, cw, ch);
      line(cw, 0, 0, ch);
    } else if (grid === "triangle") {
      line(0, ch, cw, 0);
      const denom = cw * cw + ch * ch;
      const t = (cw * ch) / denom;
      line(0, 0, t * ch, ch - t * cw);
      line(cw, ch, cw - t * ch, t * cw);
    } else if (grid === "grid4") {
      for (let k = 1; k <= 3; k++) {
        line((cw * k) / 4, 0, (cw * k) / 4, ch);
        line(0, (ch * k) / 4, cw, (ch * k) / 4);
      }
    } else {
      line(cw / 2, 0, cw / 2, ch);
      line(0, ch / 2, cw, ch / 2);
    }

    ctx.restore();
    return canvas;
  };

  return (
    <CanvasToolFrame
      toolSlug="photo-grid-overlay"
      defaultMime="image/jpeg"
      suffix="-grid"
      depsKey={`${grid}|${color}|${linePx}|${opacity}`}
      renderToCanvas={renderCanvas}
      controls={() => (
        <>
          <Select
            label="Composition guide"
            value={grid}
            options={[
              { value: "thirds", label: "Rule of Thirds (3 x 3)" },
              { value: "phi", label: "Golden Ratio (Phi Grid)" },
              { value: "diagonal", label: "Diagonal Cross" },
              { value: "triangle", label: "Golden Triangles" },
              { value: "grid4", label: "Square Alignment Grid (4 x 4)" },
              { value: "cross", label: "Center Crosshair" },
            ]}
            onChange={(v) => setGrid(v as GridStyle)}
          />
          <Field label="Guide line color">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
          <Slider label="Line thickness" unit=" px" min={1} max={6} value={linePx} onChange={setLinePx} />
          <Slider label="Line opacity" unit="%" min={20} max={100} value={opacity} onChange={setOpacity} />
        </>
      )}
    />
  );
}

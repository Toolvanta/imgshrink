"use client";

import { useEffect, useRef, useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent } from "#shared/core";
import { FileDrop, Select, Slider } from "#shared/ui";
import { decodeUniversalImage } from "../../lib/universalDecode";
import { eraseColorToAlpha } from "../../lib/pixelOps";
import { canvasToEncodedBlob } from "../../lib/encodeCanvas";

export function ColorTransparentTool() {
  const [file, setFile] = useState<File | null>(null);
  const [targetRgb, setTargetRgb] = useState<[number, number, number]>([255, 255, 255]);
  const [tolerance, setTolerance] = useState(18);
  const [feather, setFeather] = useState(12);
  const [mime, setMime] = useState<"image/png" | "image/webp">("image/png");
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const srcRgbaRef = useRef<Uint8ClampedArray | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    trackEvent("tool_start", { tool: "make-color-transparent" });
    const dec = await decodeUniversalImage(f);
    try {
      const c = document.createElement("canvas");
      c.width = dec.width;
      c.height = dec.height;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(dec.source, 0, 0);
      const data = ctx.getImageData(0, 0, dec.width, dec.height).data;
      srcRgbaRef.current = data;
      setDims({ w: dec.width, h: dec.height });
      // Default sample top-left pixel corner
      setTargetRgb([data[0], data[1], data[2]]);
    } finally {
      dec.cleanup();
    }
  };

  useEffect(() => {
    const src = srcRgbaRef.current;
    const canvas = canvasRef.current;
    if (!src || !canvas || dims.w === 0) return;
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const erased = eraseColorToAlpha(src, targetRgb, tolerance, feather);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(erased), dims.w, dims.h), 0, 0);
    void canvasToEncodedBlob(canvas, mime, 0.92).then(setOutBlob);
  }, [dims, feather, mime, targetRgb, tolerance]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const src = srcRgbaRef.current;
    if (!canvas || !src || dims.w === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(dims.w - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * dims.w)));
    const y = Math.min(dims.h - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * dims.h)));
    const i = (y * dims.w + x) * 4;
    setTargetRgb([src[i], src[i + 1], src[i + 2]]);
  };

  const hex = `#${targetRgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <FileDrop
        accept="image/*,.bmp,.ico,.webp,.heic,.heif"
        multiple={false}
        label="Drop a logo, signature, or flat-background graphic"
        hint="Click anywhere on the preview canvas to sample the background color to remove."
        onFiles={(fs) => void loadFile(fs)}
      />

      {file && (
        <div className="is-studio-split">
          <div
            style={{
              border: "1px solid var(--tk-border)",
              borderRadius: "var(--tk-radius)",
              padding: "0.5rem",
              background:
                "repeating-conic-gradient(rgba(128,128,128,0.16) 0% 25%, transparent 0% 50%) 50% / 16px 16px",
              display: "grid",
              placeItems: "center",
            }}
          >
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              title="Click to pick background color"
              style={{ maxWidth: "100%", maxHeight: "420px", height: "auto", cursor: "crosshair" }}
            />
          </div>

          <div style={{ display: "grid", gap: "0.85rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <span style={{ width: "28px", height: "28px", borderRadius: "6px", background: hex, border: "1px solid var(--tk-border)", display: "inline-block" }} />
              <div style={{ fontSize: "0.875rem" }}>
                <strong>Sampled color:</strong> <code>rgb({targetRgb.join(", ")})</code>
                <div className="tk-muted">Click preview canvas to pick another shade</div>
              </div>
            </div>
            <Slider label="Color tolerance" unit="%" min={1} max={75} value={tolerance} onChange={setTolerance} />
            <Slider label="Edge feathering" unit="%" min={0} max={50} value={feather} onChange={setFeather} />
            <Select
              label="Output format"
              value={mime}
              options={[
                { value: "image/png", label: "PNG (lossless alpha transparency)" },
                { value: "image/webp", label: "WebP (smaller transparent web asset)" },
              ]}
              onChange={(v) => setMime(v as "image/png" | "image/webp")}
            />
            {outBlob && (
              <button
                type="button"
                className="tk-btn"
                onClick={() => {
                  downloadBlob(outBlob, replaceExtension(file.name, mime === "image/png" ? "png" : "webp"));
                  trackEvent("tool_download", { tool: "make-color-transparent", type: "single" });
                }}
              >
                Download ({formatBytes(outBlob.size)})
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

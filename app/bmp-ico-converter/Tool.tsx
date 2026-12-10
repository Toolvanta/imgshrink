"use client";

import { useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent } from "#shared/core";
import { Field, FileDrop, Select, Toggle } from "#shared/ui";
import { encodeBmp24, encodeIco, isIcoSignature, parseIcoFrames } from "../../lib/bmpIco";
import { decodeUniversalImage } from "../../lib/universalDecode";

type TargetAction = "to-ico" | "to-bmp" | "extract-png";
const ALL_ICO_SIZES = [16, 32, 48, 64, 128, 256];

export function BmpIcoTool() {
  const [action, setAction] = useState<TargetAction>("to-ico");
  const [selectedSizes, setSelectedSizes] = useState<number[]>([16, 32, 48, 256]);
  const [bmpBg, setBmpBg] = useState("#ffffff");
  const [outputs, setOutputs] = useState<{ name: string; info: string; blob: Blob; url: string }[]>([]);
  const [err, setErr] = useState("");

  const toggleSize = (s: number) => {
    setSelectedSizes((prev) =>
      prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s].sort((a, b) => a - b),
    );
  };

  const handleFiles = async (files: File[]) => {
    if (!files.length) return;
    setErr("");
    setOutputs([]);
    trackEvent("tool_start", { tool: "bmp-ico-converter" });
    const next: { name: string; info: string; blob: Blob; url: string }[] = [];

    try {
      for (const f of files) {
        if (action === "extract-png") {
          const head = new Uint8Array(await f.slice(0, 8).arrayBuffer());
          if (isIcoSignature(head)) {
            const frames = parseIcoFrames(new Uint8Array(await f.arrayBuffer()));
            for (const fr of frames) {
              const mime = fr.isPng ? "image/png" : "image/bmp";
              const blob = new Blob([new Uint8Array(fr.payload)], { type: mime });
              next.push({
                name: `${f.name.replace(/\.[^.]+$/, "")}-${fr.width}x${fr.height}.${fr.isPng ? "png" : "bmp"}`,
                info: `Extracted ICO frame (${fr.width} x ${fr.height} px, ${fr.bpp} bpp)`,
                blob,
                url: URL.createObjectURL(blob),
              });
            }
            continue;
          }
        }

        const dec = await decodeUniversalImage(f);
        try {
          if (action === "to-ico") {
            const entries: { width: number; height: number; pngBytes: Uint8Array }[] = [];
            for (const s of selectedSizes) {
              const c = document.createElement("canvas");
              c.width = s;
              c.height = s;
              const ctx = c.getContext("2d");
              if (!ctx) continue;
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              const scale = Math.min(s / dec.width, s / dec.height);
              const dw = dec.width * scale;
              const dh = dec.height * scale;
              ctx.drawImage(dec.source, (s - dw) / 2, (s - dh) / 2, dw, dh);
              const pb = await new Promise<Blob>((resolve, reject) =>
                c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG frame failed"))), "image/png"),
              );
              entries.push({ width: s, height: s, pngBytes: new Uint8Array(await pb.arrayBuffer()) });
            }
            const ico = encodeIco(entries);
            const blob = new Blob([new Uint8Array(ico)], { type: "image/x-icon" });
            next.push({
              name: replaceExtension(f.name, "ico"),
              info: `Multi-size ICO (${selectedSizes.join(", ")} px)`,
              blob,
              url: URL.createObjectURL(blob),
            });
          } else if (action === "to-bmp") {
            const c = document.createElement("canvas");
            c.width = dec.width;
            c.height = dec.height;
            const ctx = c.getContext("2d");
            if (!ctx) throw new Error("Canvas unavailable");
            ctx.drawImage(dec.source, 0, 0);
            const rgba = ctx.getImageData(0, 0, dec.width, dec.height).data;
            const hex = bmpBg.replace("#", "");
            const rgb: [number, number, number] = [
              parseInt(hex.slice(0, 2), 16) || 255,
              parseInt(hex.slice(2, 4), 16) || 255,
              parseInt(hex.slice(4, 6), 16) || 255,
            ];
            const bmp = encodeBmp24(rgba, dec.width, dec.height, rgb);
            const blob = new Blob([new Uint8Array(bmp)], { type: "image/bmp" });
            next.push({
              name: replaceExtension(f.name, "bmp"),
              info: `24-bit Windows BMP (${dec.width} x ${dec.height} px)`,
              blob,
              url: URL.createObjectURL(blob),
            });
          } else {
            const c = document.createElement("canvas");
            c.width = dec.width;
            c.height = dec.height;
            c.getContext("2d")?.drawImage(dec.source, 0, 0);
            const blob = await new Promise<Blob>((resolve, reject) =>
              c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png"),
            );
            next.push({
              name: replaceExtension(f.name, "png"),
              info: `Decoded ${dec.detectedFormat} (${dec.width} x ${dec.height} px)`,
              blob,
              url: URL.createObjectURL(blob),
            });
          }
        } finally {
          dec.cleanup();
        }
      }
      setOutputs(next);
      trackEvent("tool_complete", { tool: "bmp-ico-converter", file_count: next.length, duration_ms: 40 });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Conversion failed.");
    }
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Conversion mode"
          value={action}
          options={[
            { value: "to-ico", label: "Build multi-size Windows / favicon .ico (from PNG/SVG/JPG)" },
            { value: "to-bmp", label: "Convert to 24-bit Windows .bmp" },
            { value: "extract-png", label: "Decode / extract .ico frames or .bmp files to PNG" },
          ]}
          onChange={(v) => setAction(v as TargetAction)}
        />
        {action === "to-ico" && (
          <div style={{ display: "grid", gap: "0.4rem" }}>
            <span className="tk-field-label">Icon frame sizes to bundle inside .ico</span>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {ALL_ICO_SIZES.map((s) => (
                <Toggle key={s} label={`${s}px`} checked={selectedSizes.includes(s)} onChange={() => toggleSize(s)} />
              ))}
            </div>
          </div>
        )}
        {action === "to-bmp" && (
          <Field label="Background fill for transparent pixels">
            <input type="color" value={bmpBg} onChange={(e) => setBmpBg(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
        )}
      </div>

      <FileDrop
        accept=".png,.svg,.jpg,.jpeg,.webp,.bmp,.ico,image/*"
        label="Drop PNG/SVG icons or legacy .bmp / .ico files"
        hint="Uses pure-TypeScript binary codecs right in browser memory."
        onFiles={(fs) => void handleFiles(fs)}
      />

      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {outputs.length > 0 && (
        <div style={{ display: "grid", gap: "0.5rem" }}>
          {outputs.map((o, i) => (
            <div key={`${o.name}-${i}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.7rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", gap: "0.75rem", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                <img src={o.url} alt={o.name} style={{ width: "40px", height: "40px", objectFit: "contain", background: "repeating-conic-gradient(rgba(128,128,128,0.16) 0% 25%, transparent 0% 50%) 50% / 8px 8px", borderRadius: "4px" }} />
                <div>
                  <strong>{o.name}</strong>
                  <div className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                    {o.info} | {formatBytes(o.blob.size)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="tk-btn"
                onClick={() => {
                  downloadBlob(o.blob, o.name);
                  trackEvent("tool_download", { tool: "bmp-ico-converter", type: "single" });
                }}
              >
                Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

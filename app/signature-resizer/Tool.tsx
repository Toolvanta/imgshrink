"use client";

import { useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent } from "#shared/core";
import { Field, FileDrop, Select, Slider, Toggle } from "#shared/ui";
import { decodeUniversalImage } from "../../lib/universalDecode";
import { cleanSignatureRgba, findContentBounds } from "../../lib/pixelOps";
import { searchTargetRange } from "../../lib/sizingRange";

export function SignatureResizerTool() {
  const [preset, setPreset] = useState("140x60");
  const [w, setW] = useState(140);
  const [h, setH] = useState(60);
  const [maxKb, setMaxKb] = useState(20);
  const [cleanPaper, setCleanPaper] = useState(true);
  const [autoTrim, setAutoTrim] = useState(true);
  const [whiteClip, setWhiteClip] = useState(185);
  const [outFmt, setOutFmt] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const [out, setOut] = useState<{ blob: Blob; url: string; name: string; bytes: number } | null>(null);
  const [err, setErr] = useState("");

  const applySize = (id: string) => {
    setPreset(id);
    if (id === "140x60") {
      setW(140);
      setH(60);
      setMaxKb(20);
    } else if (id === "300x120") {
      setW(300);
      setH(120);
      setMaxKb(20);
    } else if (id === "200x80") {
      setW(200);
      setH(80);
      setMaxKb(20);
    } else if (id === "400x150") {
      setW(400);
      setH(150);
      setMaxKb(30);
    }
  };

  const processSig = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setErr("");
    trackEvent("tool_start", { tool: "signature-resizer" });
    try {
      const dec = await decodeUniversalImage(file);
      try {
        const rawC = document.createElement("canvas");
        rawC.width = dec.width;
        rawC.height = dec.height;
        const rctx = rawC.getContext("2d");
        if (!rctx) throw new Error("Canvas unavailable");
        rctx.fillStyle = "#ffffff";
        rctx.fillRect(0, 0, rawC.width, rawC.height);
        rctx.drawImage(dec.source, 0, 0);

        let imgData = rctx.getImageData(0, 0, rawC.width, rawC.height);
        if (cleanPaper) {
          const cleaned = cleanSignatureRgba(imgData.data, rawC.width, rawC.height, whiteClip, 1.7);
          imgData = new ImageData(new Uint8ClampedArray(cleaned), rawC.width, rawC.height);
          rctx.putImageData(imgData, 0, 0);
        }

        const bounds = autoTrim
          ? findContentBounds(imgData.data, rawC.width, rawC.height, "nonwhite", 18) ?? { x: 0, y: 0, w: rawC.width, h: rawC.height }
          : { x: 0, y: 0, w: rawC.width, h: rawC.height };

        const padRatio = 0.08;
        const target = document.createElement("canvas");
        target.width = w;
        target.height = h;
        const tctx = target.getContext("2d");
        if (!tctx) throw new Error("Canvas unavailable");
        if (outFmt === "image/jpeg") {
          tctx.fillStyle = "#ffffff";
          tctx.fillRect(0, 0, w, h);
        }
        const availW = w * (1 - padRatio * 2);
        const availH = h * (1 - padRatio * 2);
        const s = Math.min(availW / bounds.w, availH / bounds.h);
        const dw = bounds.w * s;
        const dh = bounds.h * s;
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = "high";
        tctx.drawImage(rawC, bounds.x, bounds.y, bounds.w, bounds.h, (w - dw) / 2, (h - dh) / 2, dw, dh);

        let blob: Blob;
        if (outFmt === "image/png") {
          // Make white transparent when PNG is requested!
          const pData = tctx.getImageData(0, 0, w, h);
          const d = pData.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) d[i + 3] = 0;
          }
          tctx.putImageData(pData, 0, 0);
          blob = await new Promise<Blob>((resolve, reject) =>
            target.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png"),
          );
        } else {
          const searched = await searchTargetRange(
            async (q) =>
              await new Promise<Blob>((resolve, reject) =>
                target.toBlob((b) => (b ? resolve(b) : reject(new Error("JPG failed"))), "image/jpeg", q),
              ),
            maxKb * 1024,
            0,
          );
          blob = searched.blob;
        }

        const nextUrl = URL.createObjectURL(blob);
        setOut({
          blob,
          url: nextUrl,
          name: replaceExtension(file.name, outFmt === "image/png" ? "png" : "jpg"),
          bytes: blob.size,
        });
        trackEvent("tool_complete", { tool: "signature-resizer", file_count: 1, duration_ms: 40 });
      } finally {
        dec.cleanup();
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not process signature.");
    }
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Signature pixel preset"
          value={preset}
          options={[
            { value: "140x60", label: "140 x 60 px (under 20 KB)" },
            { value: "200x80", label: "200 x 80 px (under 20 KB)" },
            { value: "300x120", label: "300 x 120 px (under 20 KB)" },
            { value: "400x150", label: "400 x 150 px (under 30 KB)" },
            { value: "custom", label: "Custom pixels" },
          ]}
          onChange={applySize}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.65rem" }}>
          <Field label="Width (px)">
            <input type="number" min={60} max={1200} value={w} onChange={(e) => { setPreset("custom"); setW(Number(e.target.value) || 140); }} />
          </Field>
          <Field label="Height (px)">
            <input type="number" min={30} max={600} value={h} onChange={(e) => { setPreset("custom"); setH(Number(e.target.value) || 60); }} />
          </Field>
          <Field label="Max KB limit">
            <input type="number" min={5} max={500} value={maxKb} onChange={(e) => setMaxKb(Math.max(5, Number(e.target.value) || 20))} />
          </Field>
        </div>
        <Select
          label="Output format"
          value={outFmt}
          options={[
            { value: "image/jpeg", label: "JPG on pure white paper (portal forms)" },
            { value: "image/png", label: "Transparent PNG (PDF/Doc overlay)" },
          ]}
          onChange={(v) => setOutFmt(v as "image/jpeg" | "image/png")}
        />
        <Toggle label="Auto-trim blank paper margins" checked={autoTrim} onChange={setAutoTrim} />
        <Toggle label="Whiten paper & sharpen ink" checked={cleanPaper} onChange={setCleanPaper} />
        {cleanPaper && (
          <Slider label="Paper cleanup threshold" min={120} max={235} value={whiteClip} onChange={setWhiteClip} />
        )}
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp"
        multiple={false}
        label="Drop your scanned or photographed signature"
        hint="Runs locally on your device. Never uploads handwritten signatures."
        onFiles={(fs) => void processSig(fs)}
      />

      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {out && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "0.85rem", alignItems: "center" }}>
            <img src={out.url} alt="Cleaned signature" style={{ width: "140px", height: "60px", objectFit: "contain", background: "#fff", border: "1px solid var(--tk-border)", borderRadius: "6px" }} />
            <div>
              <strong>{out.name}</strong>
              <p className="tk-muted" style={{ margin: "0.2rem 0 0", fontSize: "0.85rem" }}>
                {w} x {h} px | <strong>{formatBytes(out.bytes)}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="tk-btn"
            onClick={() => {
              downloadBlob(out.blob, out.name);
              trackEvent("tool_download", { tool: "signature-resizer", type: "single" });
            }}
          >
            Download signature
          </button>
        </div>
      )}
    </div>
  );
}

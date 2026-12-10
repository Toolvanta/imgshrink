"use client";

import { useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent, uniqueNames } from "#shared/core";
import { Field, FileDrop, ProgressBar, Select, Toggle } from "#shared/ui";
import { cleanSignatureRgba } from "../../lib/pixelOps";
import { PORTAL_SIZE_PRESETS, searchTargetRange } from "../../lib/sizingRange";
import { decodeUniversalImage } from "../../lib/universalDecode";

type TargetResult = {
  id: string;
  name: string;
  beforeBytes: number;
  afterBytes: number;
  w: number;
  h: number;
  quality: number;
  status: string;
  note: string;
  blob: Blob;
};

export function TargetSize() {
  const [presetId, setPresetId] = useState("govt-20-50");
  const [minKb, setMinKb] = useState(20);
  const [maxKb, setMaxKb] = useState(50);
  const [signatureMode, setSignatureMode] = useState(false);
  const [fmt, setFmt] = useState<"image/jpeg" | "image/webp">("image/jpeg");
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<TargetResult[]>([]);
  const [err, setErr] = useState("");

  const pickPreset = (id: string) => {
    setPresetId(id);
    const found = PORTAL_SIZE_PRESETS.find((p) => p.id === id);
    if (found && id !== "custom") {
      setMinKb(found.minKb);
      setMaxKb(found.maxKb);
      setSignatureMode(Boolean(found.signatureMode));
    }
  };

  const runFiles = async (files: File[]) => {
    if (!files.length) return;
    if (minKb > maxKb) {
      setErr("Minimum KB cannot exceed Maximum KB.");
      return;
    }
    setErr("");
    setBusy(true);
    setResults([]);
    setProg({ done: 0, total: files.length });
    trackEvent("tool_start", { tool: "compress-to-target-size" });
    const started = performance.now();

    const ext = fmt === "image/webp" ? "webp" : "jpg";
    const names = uniqueNames(files.map((f) => replaceExtension(f.name, ext)));
    const out: TargetResult[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const dec = await decodeUniversalImage(f);
        try {
          const baseCanvas = document.createElement("canvas");
          baseCanvas.width = dec.width;
          baseCanvas.height = dec.height;
          const bctx = baseCanvas.getContext("2d");
          if (!bctx) throw new Error("Canvas unavailable");
          bctx.fillStyle = "#ffffff";
          bctx.fillRect(0, 0, dec.width, dec.height);
          bctx.drawImage(dec.source, 0, 0);
          if (signatureMode) {
            const img = bctx.getImageData(0, 0, dec.width, dec.height);
            const clean = cleanSignatureRgba(img.data, dec.width, dec.height, 185, 1.6);
            bctx.putImageData(new ImageData(new Uint8ClampedArray(clean), dec.width, dec.height), 0, 0);
          }

          const searched = await searchTargetRange(
            async (q, scale) => {
              const cw = Math.max(40, Math.round(dec.width * scale));
              const ch = Math.max(40, Math.round(dec.height * scale));
              const c = document.createElement("canvas");
              c.width = cw;
              c.height = ch;
              const ctx = c.getContext("2d");
              if (!ctx) throw new Error("Canvas unavailable");
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(baseCanvas, 0, 0, cw, ch);
              return await new Promise<Blob>((resolve, reject) =>
                c.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode error"))), fmt, q),
              );
            },
            maxKb * 1024,
            minKb * 1024,
          );

          out.push({
            id: `${i}-${f.name}`,
            name: names[i],
            beforeBytes: f.size,
            afterBytes: searched.blob.size,
            w: Math.max(40, Math.round(dec.width * searched.scale)),
            h: Math.max(40, Math.round(dec.height * searched.scale)),
            quality: Math.round(searched.quality * 100),
            status: searched.status,
            note: searched.note,
            blob: searched.blob,
          });
        } finally {
          dec.cleanup();
        }
        setProg({ done: i + 1, total: files.length });
      }
      setResults(out);
      trackEvent("tool_complete", {
        tool: "compress-to-target-size",
        file_count: out.length,
        duration_ms: Math.round(performance.now() - started),
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Target compression failed.");
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!results.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(results.map((r) => ({ name: r.name, blob: r.blob })));
    downloadBlob(zip, `under-${maxKb}kb-images.zip`);
    trackEvent("tool_download", { tool: "compress-to-target-size", type: "zip" });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Quick size preset"
          value={presetId}
          options={PORTAL_SIZE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          onChange={pickPreset}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem" }}>
          <Field label="Minimum KB (0 = no floor)">
            <input type="number" min={0} max={5000} value={minKb} onChange={(e) => { setPresetId("custom"); setMinKb(Math.max(0, Number(e.target.value) || 0)); }} />
          </Field>
          <Field label="Target Maximum KB">
            <input type="number" min={5} max={10000} value={maxKb} onChange={(e) => { setPresetId("custom"); setMaxKb(Math.max(5, Number(e.target.value) || 50)); }} />
          </Field>
          <Select
            label="Output format"
            value={fmt}
            options={[
              { value: "image/jpeg", label: "JPG (portal standard)" },
              { value: "image/webp", label: "WebP (smaller bytes)" },
            ]}
            onChange={(v) => setFmt(v as "image/jpeg" | "image/webp")}
          />
        </div>
        <Toggle
          label="Signature Mode (whiten scanned paper & sharpen ink before hitting KB)"
          checked={signatureMode}
          onChange={setSignatureMode}
        />
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp,.tiff"
        label={`Drop images to fit ${minKb > 0 ? `${minKb} to ` : "under "}${maxKb} KB`}
        hint="Automatic binary search picks the highest quality cleanly inside your target bytes."
        onFiles={(fs) => void runFiles(fs)}
      />

      {busy && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} />}
      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.65rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Results ({results.length})</strong>
            {results.length > 1 && (
              <button type="button" className="tk-btn" onClick={() => void downloadZip()}>
                Download all (.zip)
              </button>
            )}
          </div>
          {results.map((r) => (
            <div
              key={r.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.7rem 0.85rem",
                border: "1px solid var(--tk-border)",
                borderRadius: "var(--tk-radius)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <strong>{r.name}</strong>
                <div className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                  {r.w} x {r.h} px at {r.quality}% | {formatBytes(r.beforeBytes)} to <strong>{formatBytes(r.afterBytes)}</strong> ({r.status === "hit" ? "Target matched" : r.status})
                </div>
                <small className="tk-muted">{r.note}</small>
              </div>
              <button
                type="button"
                className="tk-btn"
                onClick={() => {
                  downloadBlob(r.blob, r.name);
                  trackEvent("tool_download", { tool: "compress-to-target-size", type: "single" });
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

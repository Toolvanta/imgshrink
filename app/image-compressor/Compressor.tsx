"use client";

import { useEffect, useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent, uniqueNames } from "#shared/core";
import { Field, FileDrop, ProgressBar, Select, Slider, Toggle } from "#shared/ui";
import { extractJpegMetadataSegments, injectJpegMetadataSegments } from "../../lib/exifCopy";
import { canvasToEncodedBlob, extForMime, type OutputMime } from "../../lib/encodeCanvas";
import { canvasSupportsMime, decodeUniversalImage } from "../../lib/universalDecode";
import { CompareSlider } from "../_components/CompareSlider";

type CompressedResult = {
  id: string;
  inputName: string;
  outputName: string;
  beforeBytes: number;
  afterBytes: number;
  w: number;
  h: number;
  beforeUrl: string;
  afterUrl: string;
  blob: Blob;
};

export function Compressor() {
  const [preset, setPreset] = useState<"auto" | "light" | "compact" | "custom">("auto");
  const [quality, setQuality] = useState(78);
  const [maxDim, setMaxDim] = useState(0);
  const [mime, setMime] = useState<OutputMime>("image/jpeg");
  const [stripMeta, setStripMeta] = useState(true);
  const [avifOk, setAvifOk] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<CompressedResult[]>([]);
  const [compareIdx, setCompareIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [err, setErr] = useState("");

  useEffect(() => {
    void canvasSupportsMime("image/avif").then(setAvifOk);
  }, []);

  const applyPreset = (v: "auto" | "light" | "compact" | "custom") => {
    setPreset(v);
    if (v === "auto") setQuality(78);
    else if (v === "light") setQuality(90);
    else if (v === "compact") setQuality(62);
  };

  const compressBatch = async (incoming: File[], forceMime?: OutputMime) => {
    const activeFiles = incoming;
    if (!activeFiles.length) return;
    const useMime = forceMime ?? mime;
    if (forceMime) setMime(forceMime);
    setFiles(activeFiles);
    setBusy(true);
    setErr("");
    setResults([]);
    setCompareIdx(null);
    setProg({ done: 0, total: activeFiles.length });
    trackEvent("tool_start", { tool: "image-compressor" });
    const started = performance.now();

    const ext = extForMime(useMime);
    const outNames = uniqueNames(activeFiles.map((f) => replaceExtension(f.name, ext)));
    const next: CompressedResult[] = [];

    try {
      for (let i = 0; i < activeFiles.length; i++) {
        const f = activeFiles[i];
        const dec = await decodeUniversalImage(f);
        try {
          const scale = maxDim > 0 ? Math.min(1, maxDim / Math.max(dec.width, dec.height)) : 1;
          const cw = Math.max(1, Math.round(dec.width * scale));
          const ch = Math.max(1, Math.round(dec.height * scale));
          const c = document.createElement("canvas");
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(dec.source, 0, 0, cw, ch);

          let blob = await canvasToEncodedBlob(c, useMime, quality / 100, "#ffffff");
          if (!stripMeta && useMime === "image/jpeg" && /jpe?g$/i.test(f.name)) {
            const segs = extractJpegMetadataSegments(new Uint8Array(await f.arrayBuffer()));
            if (segs.length) {
              const rawOut = new Uint8Array(await blob.arrayBuffer());
              blob = new Blob([new Uint8Array(injectJpegMetadataSegments(rawOut, segs))], { type: "image/jpeg" });
            }
          }

          next.push({
            id: `${i}-${f.name}`,
            inputName: f.name,
            outputName: outNames[i],
            beforeBytes: f.size,
            afterBytes: blob.size,
            w: cw,
            h: ch,
            beforeUrl: URL.createObjectURL(f),
            afterUrl: URL.createObjectURL(blob),
            blob,
          });
        } finally {
          dec.cleanup();
        }
        setProg({ done: i + 1, total: activeFiles.length });
      }
      setResults(next);
      trackEvent("tool_complete", {
        tool: "image-compressor",
        file_count: next.length,
        duration_ms: Math.round(performance.now() - started),
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Compression failed.");
    } finally {
      setBusy(false);
    }
  };

  const totalBefore = results.reduce((s, r) => s + r.beforeBytes, 0);
  const totalAfter = results.reduce((s, r) => s + r.afterBytes, 0);
  const savedBytes = Math.max(0, totalBefore - totalAfter);
  const savedPct = totalBefore > 0 ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100) : 0;

  const downloadZip = async () => {
    if (!results.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(results.map((r) => ({ name: r.outputName, blob: r.blob })));
    downloadBlob(zip, "compressed-images.zip");
    trackEvent("tool_download", { tool: "image-compressor", type: "zip" });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
          <Select
            label="Compression strength"
            value={preset}
            options={[
              { value: "auto", label: "Auto balanced (78% quality)" },
              { value: "light", label: "Light touch (90% crisp photos)" },
              { value: "compact", label: "Compact web (62% lighter)" },
              { value: "custom", label: "Custom quality" },
            ]}
            onChange={(v) => applyPreset(v as "auto" | "light" | "compact" | "custom")}
          />
          <Select
            label="Output format"
            value={mime}
            options={[
              { value: "image/jpeg", label: "JPG (smaller photos)" },
              { value: "image/webp", label: "WebP (up to 35% smaller than JPG)" },
              ...(avifOk ? [{ value: "image/avif", label: "AVIF (smallest modern web)" }] : []),
              { value: "image/png", label: "PNG (lossless)" },
            ]}
            onChange={(v) => setMime(v as OutputMime)}
          />
          <Field label="Max width/height clamp (0 = original)">
            <input type="number" min={0} max={8000} step={100} value={maxDim} onChange={(e) => setMaxDim(Math.max(0, Number(e.target.value) || 0))} />
          </Field>
        </div>

        {mime !== "image/png" && (
          <Slider
            label="Quality"
            unit="%"
            min={20}
            max={98}
            value={quality}
            onChange={(v) => {
              setPreset("custom");
              setQuality(v);
            }}
          />
        )}

        <Toggle
          label="Strip camera EXIF GPS & metadata to save extra kilobytes"
          checked={stripMeta}
          onChange={setStripMeta}
        />

        {files.length > 0 && (
          <div>
            <button type="button" className="tk-btn tk-btn-ghost" disabled={busy} onClick={() => void compressBatch(files)}>
              Re-run with updated settings
            </button>
          </div>
        )}
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp,.tiff,.avif"
        label="Drop images to compress locally in batch"
        hint="PNG, JPG, WebP, HEIC, AVIF, BMP, TIFF. Nothing leaves your browser."
        onFiles={(fs) => void compressBatch(fs)}
      />

      {busy && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} />}
      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", padding: "0.75rem 0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-brand-soft)" }}>
            <span>
              <strong>Total saved: {formatBytes(savedBytes)} ({savedPct}%)</strong>{" "}
              <span className="tk-muted">({formatBytes(totalBefore)} to {formatBytes(totalAfter)})</span>
            </span>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {mime === "image/jpeg" && savedPct < 35 && (
                <button type="button" className="tk-btn tk-btn-ghost" onClick={() => void compressBatch(files, "image/webp")}>
                  Try WebP for smaller size
                </button>
              )}
              {results.length > 1 && (
                <button type="button" className="tk-btn" onClick={() => void downloadZip()}>
                  Download all (.zip)
                </button>
              )}
            </div>
          </div>

          {compareIdx !== null && results[compareIdx] && (
            <div style={{ display: "grid", gap: "0.5rem" }}>
              <CompareSlider
                beforeUrl={results[compareIdx].beforeUrl}
                afterUrl={results[compareIdx].afterUrl}
                beforeLabel={`Original (${formatBytes(results[compareIdx].beforeBytes)})`}
                afterLabel={`Compressed (${formatBytes(results[compareIdx].afterBytes)})`}
                width={results[compareIdx].w}
                height={results[compareIdx].h}
              />
            </div>
          )}

          {results.map((r, idx) => {
            const pct = r.beforeBytes > 0 ? Math.round(((r.beforeBytes - r.afterBytes) / r.beforeBytes) * 100) : 0;
            return (
              <div
                key={r.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  padding: "0.65rem 0.85rem",
                  border: "1px solid var(--tk-border)",
                  borderRadius: "var(--tk-radius)",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>{r.outputName}</strong>
                  <div className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                    {r.w} x {r.h} px | {formatBytes(r.beforeBytes)} to <strong>{formatBytes(r.afterBytes)}</strong> ({pct > 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.45rem" }}>
                  <button
                    type="button"
                    className="tk-btn tk-btn-ghost"
                    style={{ minHeight: "36px" }}
                    onClick={() => setCompareIdx((cur) => (cur === idx ? null : idx))}
                  >
                    {compareIdx === idx ? "Hide compare" : "Compare"}
                  </button>
                  <button
                    type="button"
                    className="tk-btn"
                    style={{ minHeight: "36px" }}
                    onClick={() => {
                      downloadBlob(r.blob, r.outputName);
                      trackEvent("tool_download", { tool: "image-compressor", type: "single" });
                    }}
                  >
                    Download
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

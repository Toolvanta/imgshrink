"use client";

import { useRef, useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent, uniqueNames } from "#shared/core";
import { Field, FileDrop, ProgressBar, Select, Slider, Toggle } from "#shared/ui";
import { decodeUniversalImage } from "../../lib/universalDecode";
import { canvasToEncodedBlob, extForMime, type OutputMime } from "../../lib/encodeCanvas";

type ResizeMode = "longest" | "cover" | "contain" | "percent";

type BatchItem = {
  name: string;
  beforeBytes: number;
  afterBytes: number;
  w: number;
  h: number;
  blob: Blob;
};

export function BatchResizerTool() {
  const [mode, setMode] = useState<ResizeMode>("longest");
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(1200);
  const [percent, setPercent] = useState(50);
  const [swapPortrait, setSwapPortrait] = useState(true);
  const [noEnlarge, setNoEnlarge] = useState(true);
  const [mime, setMime] = useState<OutputMime>("image/jpeg");
  const [quality, setQuality] = useState(86);
  const [running, setRunning] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<BatchItem[]>([]);
  const [err, setErr] = useState("");
  const cancelledRef = useRef(false);

  const runBatch = async (files: File[]) => {
    if (!files.length) return;
    cancelledRef.current = false;
    setRunning(true);
    setErr("");
    setResults([]);
    setProg({ done: 0, total: files.length });
    trackEvent("tool_start", { tool: "batch-image-resizer" });
    const started = performance.now();
    const ext = extForMime(mime);
    const outNames = uniqueNames(files.map((f) => replaceExtension(f.name, ext)));
    const next: BatchItem[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        if (cancelledRef.current) break;
        const f = files[i];
        const dec = await decodeUniversalImage(f);
        try {
          let tw = width;
          let th = height;
          if (mode === "percent") {
            const p = Math.max(5, Math.min(300, percent)) / 100;
            tw = Math.max(1, Math.round(dec.width * p));
            th = Math.max(1, Math.round(dec.height * p));
          } else if (mode === "longest") {
            const cap = Math.max(16, width);
            const scale = noEnlarge ? Math.min(1, cap / Math.max(dec.width, dec.height)) : cap / Math.max(dec.width, dec.height);
            tw = Math.max(1, Math.round(dec.width * scale));
            th = Math.max(1, Math.round(dec.height * scale));
          } else if (swapPortrait && dec.height > dec.width && tw > th) {
            [tw, th] = [th, tw];
          }

          if (noEnlarge && (mode === "cover" || mode === "contain") && dec.width < tw && dec.height < th) {
            tw = dec.width;
            th = dec.height;
          }

          const c = document.createElement("canvas");
          c.width = tw;
          c.height = th;
          const ctx = c.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";

          if (mode === "contain") {
            if (mime === "image/jpeg") {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, tw, th);
            }
            const s = Math.min(tw / dec.width, th / dec.height);
            const dw = dec.width * s;
            const dh = dec.height * s;
            ctx.drawImage(dec.source, (tw - dw) / 2, (th - dh) / 2, dw, dh);
          } else if (mode === "cover") {
            const s = Math.max(tw / dec.width, th / dec.height);
            const dw = dec.width * s;
            const dh = dec.height * s;
            ctx.drawImage(dec.source, (tw - dw) / 2, (th - dh) / 2, dw, dh);
          } else {
            ctx.drawImage(dec.source, 0, 0, tw, th);
          }

          const blob = await canvasToEncodedBlob(c, mime, quality / 100);
          next.push({ name: outNames[i], beforeBytes: f.size, afterBytes: blob.size, w: tw, h: th, blob });
        } finally {
          dec.cleanup();
        }
        setProg({ done: i + 1, total: files.length });
        // Yield to UI paint every 3 items
        if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0));
      }
      setResults(next);
      trackEvent("tool_complete", { tool: "batch-image-resizer", file_count: next.length, duration_ms: Math.round(performance.now() - started) });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Batch resize failed.");
    } finally {
      setRunning(false);
    }
  };

  const downloadZip = async () => {
    if (!results.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(results.map((r) => ({ name: r.name, blob: r.blob })));
    downloadBlob(zip, "resized-batch.zip");
    trackEvent("tool_download", { tool: "batch-image-resizer", type: "zip" });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Batch sizing rule"
          value={mode}
          options={[
            { value: "longest", label: "Max longest side (keeps natural aspect ratio)" },
            { value: "cover", label: "Exact box (crop to fill)" },
            { value: "contain", label: "Exact box (pad to fit)" },
            { value: "percent", label: "Scale by percentage (%)" },
          ]}
          onChange={(v) => setMode(v as ResizeMode)}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem" }}>
          {mode === "percent" ? (
            <Field label="Scale percentage (%)">
              <input type="number" min={5} max={300} value={percent} onChange={(e) => setPercent(Number(e.target.value) || 50)} />
            </Field>
          ) : (
            <>
              <Field label={mode === "longest" ? "Max longest side (px)" : "Target width (px)"}>
                <input type="number" min={16} max={12000} value={width} onChange={(e) => setWidth(Number(e.target.value) || 1200)} />
              </Field>
              {mode !== "longest" && (
                <Field label="Target height (px)">
                  <input type="number" min={16} max={12000} value={height} onChange={(e) => setHeight(Number(e.target.value) || 1200)} />
                </Field>
              )}
            </>
          )}
        </div>
        {(mode === "cover" || mode === "contain") && (
          <Toggle label="Auto-swap W x H for portrait photos" checked={swapPortrait} onChange={setSwapPortrait} />
        )}
        <Toggle label="Never enlarge small photos above original pixels" checked={noEnlarge} onChange={setNoEnlarge} />
        <Select
          label="Output format"
          value={mime}
          options={[
            { value: "image/jpeg", label: "JPG (smaller photos)" },
            { value: "image/webp", label: "WebP (smaller modern web)" },
            { value: "image/png", label: "PNG (lossless)" },
          ]}
          onChange={(v) => setMime(v as OutputMime)}
        />
        {mime !== "image/png" && <Slider label="Quality" unit="%" min={30} max={100} value={quality} onChange={setQuality} />}
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp,.ico,.tif,.tiff"
        allowFolders={true}
        label="Drop up to hundreds of photos or a folder"
        hint="Sequential clean memory processing + single ZIP download."
        onFiles={(fs) => void runBatch(fs)}
      />

      {running && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} onCancel={() => { cancelledRef.current = true; }} />}
      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Resized {results.length} files</strong>
            <button type="button" className="tk-btn" onClick={() => void downloadZip()}>
              Download all (.zip)
            </button>
          </div>
          <div style={{ maxHeight: "260px", overflowY: "auto", display: "grid", gap: "0.4rem" }}>
            {results.map((r, i) => (
              <div key={`${r.name}-${i}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 0.75rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius-sm)" }}>
                <span>
                  <strong>{r.name}</strong> <span className="tk-muted">({r.w} x {r.h} px, {formatBytes(r.beforeBytes)} to {formatBytes(r.afterBytes)})</span>
                </span>
                <button type="button" className="tk-btn tk-btn-ghost" style={{ minHeight: "32px" }} onClick={() => downloadBlob(r.blob, r.name)}>
                  Save
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

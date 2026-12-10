"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent, uniqueNames } from "#shared/core";
import { FileDrop, ProgressBar, Select, Slider } from "#shared/ui";
import { extForMime, type OutputMime } from "../../lib/encodeCanvas";

const CompareSlider = lazy(() => import("./CompareSlider").then((m) => ({ default: m.CompareSlider })));

export interface CanvasRenderJobResult {
  id: string;
  inputName: string;
  outputName: string;
  beforeBytes: number;
  afterBytes: number;
  beforeUrl: string;
  afterUrl: string;
  blob: Blob;
  width: number;
  height: number;
  outWidth: number;
  outHeight: number;
}

export type CanvasToolFrameProps = {
  toolSlug: string;
  accept?: string;
  multiple?: boolean;
  defaultMime?: OutputMime;
  defaultQuality?: number;
  showFormatControls?: boolean;
  showCompare?: boolean;
  dropLabel?: string;
  dropHint?: string;
  actionLabel?: string;
  controls: (ctx: {
    previewWidth: number;
    previewHeight: number;
    hasFile: boolean;
    activeFile: File | null;
    triggerPreview: () => void;
  }) => React.ReactNode;
  renderToCanvas: (
    source: CanvasImageSource,
    width: number,
    height: number,
    file: File,
    index: number,
    isPreview: boolean,
  ) => Promise<HTMLCanvasElement> | HTMLCanvasElement;
  depsKey: string;
  suffix?: string;
};

/** Shared lightweight batch + live-preview studio frame for pixel/canvas tools. */
export function CanvasToolFrame({
  toolSlug,
  accept = "image/*,.heic,.heif,.bmp,.ico,.tif,.tiff,.svg",
  multiple = true,
  defaultMime = "image/jpeg",
  defaultQuality = 88,
  showFormatControls = true,
  showCompare = false,
  dropLabel = "Drop photos here or click to browse",
  dropHint = "Runs 100% in your browser. PNG, JPG, WebP, HEIC, AVIF, BMP, ICO, SVG, TIFF.",
  actionLabel,
  controls,
  renderToCanvas,
  depsKey,
  suffix = "",
}: CanvasToolFrameProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [mime, setMime] = useState<OutputMime>(defaultMime);
  const [quality, setQuality] = useState(defaultQuality);
  const [avifOk, setAvifOk] = useState(false);
  const [previewDims, setPreviewDims] = useState({ w: 0, h: 0 });
  const [previewBeforeUrl, setPreviewBeforeUrl] = useState("");
  const [previewAfterUrl, setPreviewAfterUrl] = useState("");
  const [viewCompare, setViewCompare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [errorMsg, setErrorMsg] = useState("");
  const [results, setResults] = useState<CanvasRenderJobResult[]>([]);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    c.toBlob((b) => {
      if (b?.type === "image/avif") setAvifOk(true);
    }, "image/avif", 0.8);
    const urls = urlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const refreshPreview = useCallback(async () => {
    const file = files[activeIdx];
    if (!file) return;
    setErrorMsg("");
    try {
      const [{ decodeUniversalImage }, { canvasToEncodedBlob }] = await Promise.all([
        import("../../lib/universalDecode"),
        import("../../lib/encodeCanvas"),
      ]);
      const dec = await decodeUniversalImage(file);
      try {
        setPreviewDims({ w: dec.width, h: dec.height });
        const outCanvas = await renderToCanvas(dec.source, dec.width, dec.height, file, activeIdx, true);
        const target = previewCanvasRef.current;
        if (target) {
          target.width = outCanvas.width;
          target.height = outCanvas.height;
          const ctx = target.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, target.width, target.height);
            ctx.drawImage(outCanvas, 0, 0);
          }
        }
        if (showCompare) {
          const rawC = document.createElement("canvas");
          rawC.width = dec.width;
          rawC.height = dec.height;
          rawC.getContext("2d")?.drawImage(dec.source, 0, 0);
          const [bUrl, aUrl] = await Promise.all([
            new Promise<string>((r) => rawC.toBlob((b) => r(b ? URL.createObjectURL(b) : ""), "image/png")),
            canvasToEncodedBlob(outCanvas, mime, quality / 100).then((b) => URL.createObjectURL(b)),
          ]);
          setPreviewBeforeUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return bUrl;
          });
          setPreviewAfterUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return aUrl;
          });
        }
      } finally {
        dec.cleanup();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not render preview.");
    }
  }, [activeIdx, files, mime, quality, renderToCanvas, showCompare]);

  useEffect(() => {
    void refreshPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, files, depsKey, mime, quality]);

  const onDropFiles = (incoming: File[]) => {
    if (!incoming.length) return;
    const next = multiple ? [...files, ...incoming].slice(0, 40) : [incoming[0]];
    setFiles(next);
    setActiveIdx(0);
    setResults([]);
    trackEvent("tool_start", { tool: toolSlug });
  };

  const runBatch = async () => {
    if (!files.length) return;
    setBusy(true);
    setErrorMsg("");
    setProgress({ done: 0, total: files.length });
    const started = performance.now();
    const out: CanvasRenderJobResult[] = [];
    const ext = extForMime(mime);
    const desiredNames = files.map((f) => {
      const base = replaceExtension(f.name, ext);
      if (!suffix) return base;
      const dot = base.lastIndexOf(".");
      return dot > 0 ? `${base.slice(0, dot)}${suffix}${base.slice(dot)}` : `${base}${suffix}`;
    });
    const finalNames = uniqueNames(desiredNames);

    try {
      const [{ decodeUniversalImage }, { canvasToEncodedBlob }] = await Promise.all([
        import("../../lib/universalDecode"),
        import("../../lib/encodeCanvas"),
      ]);
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const dec = await decodeUniversalImage(f);
        try {
          const rendered = await renderToCanvas(dec.source, dec.width, dec.height, f, i, false);
          const blob = await canvasToEncodedBlob(rendered, mime, quality / 100);
          const afterUrl = URL.createObjectURL(blob);
          const beforeUrl = URL.createObjectURL(f);
          urlsRef.current.push(afterUrl, beforeUrl);
          out.push({
            id: `${i}-${f.name}`,
            inputName: f.name,
            outputName: finalNames[i],
            beforeBytes: f.size,
            afterBytes: blob.size,
            beforeUrl,
            afterUrl,
            blob,
            width: dec.width,
            height: dec.height,
            outWidth: rendered.width,
            outHeight: rendered.height,
          });
        } finally {
          dec.cleanup();
        }
        setProgress({ done: i + 1, total: files.length });
      }
      setResults(out);
      trackEvent("tool_complete", {
        tool: toolSlug,
        file_count: out.length,
        duration_ms: Math.round(performance.now() - started),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Processing failed";
      setErrorMsg(msg);
      trackEvent("tool_error", { tool: toolSlug, error_code: msg.slice(0, 60) });
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!results.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(results.map((r) => ({ name: r.outputName, blob: r.blob })));
    downloadBlob(zip, `${toolSlug}-files.zip`);
    trackEvent("tool_download", { tool: toolSlug, type: "zip" });
  };

  const formatOptions = [
    { value: "image/jpeg", label: "JPG (smaller photos)" },
    { value: "image/png", label: "PNG (lossless + alpha)" },
    { value: "image/webp", label: "WebP (modern web + alpha)" },
    ...(avifOk ? [{ value: "image/avif", label: "AVIF (compact modern)" }] : []),
  ];

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <FileDrop accept={accept} multiple={multiple} label={dropLabel} hint={dropHint} onFiles={onDropFiles} />

      {files.length > 0 && (
        <div className="is-studio-split">
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {files.length > 1 && (
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                <span className="tk-muted" style={{ fontSize: "0.8125rem" }}>Previewing:</span>
                {files.slice(0, 8).map((f, idx) => (
                  <button
                    key={`${f.name}-${idx}`}
                    type="button"
                    className={idx === activeIdx ? "tk-btn" : "tk-btn tk-btn-ghost"}
                    style={{ minHeight: "32px", padding: "0.25rem 0.65rem", fontSize: "0.8125rem" }}
                    onClick={() => setActiveIdx(idx)}
                  >
                    {idx + 1}. {f.name.slice(0, 18)}
                  </button>
                ))}
                {files.length > 8 && (
                  <span className="tk-muted" style={{ fontSize: "0.8125rem" }}>+{files.length - 8} more</span>
                )}
              </div>
            )}

            {showCompare && previewBeforeUrl && previewAfterUrl && viewCompare ? (
              <Suspense fallback={<p className="tk-muted">Loading comparison view...</p>}>
                <CompareSlider
                  beforeUrl={previewBeforeUrl}
                  afterUrl={previewAfterUrl}
                  width={previewDims.w}
                  height={previewDims.h}
                />
              </Suspense>
            ) : (
              <div
                style={{
                  border: "1px solid var(--tk-border)",
                  borderRadius: "var(--tk-radius)",
                  padding: "0.5rem",
                  background:
                    "repeating-conic-gradient(rgba(128,128,128,0.14) 0% 25%, transparent 0% 50%) 50% / 16px 16px",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <canvas
                  ref={previewCanvasRef}
                  style={{ maxWidth: "100%", maxHeight: "420px", height: "auto", display: "block" }}
                />
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <span className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                {previewDims.w > 0 ? `${previewDims.w} x ${previewDims.h} px` : "Loading preview..."} ({files.length}{" "}
                {files.length === 1 ? "file" : "files"} queued)
              </span>
              {showCompare && previewBeforeUrl && previewAfterUrl && (
                <button
                  type="button"
                  className="tk-btn tk-btn-ghost"
                  style={{ minHeight: "32px", padding: "0.25rem 0.65rem", fontSize: "0.8125rem" }}
                  onClick={() => setViewCompare((v) => !v)}
                >
                  {viewCompare ? "Canvas view" : "Compare before/after"}
                </button>
              )}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: "0.85rem",
              padding: "0.9rem",
              border: "1px solid var(--tk-border)",
              borderRadius: "var(--tk-radius)",
              background: "var(--tk-surface)",
            }}
          >
            {controls({
              previewWidth: previewDims.w,
              previewHeight: previewDims.h,
              hasFile: files.length > 0,
              activeFile: files[activeIdx] ?? null,
              triggerPreview: () => void refreshPreview(),
            })}

            {showFormatControls && (
              <>
                <Select
                  label="Output format"
                  value={mime}
                  options={formatOptions}
                  onChange={(v) => setMime(v as OutputMime)}
                />
                {mime !== "image/png" && (
                  <Slider
                    label="Quality"
                    unit="%"
                    min={25}
                    max={100}
                    value={quality}
                    onChange={setQuality}
                  />
                )}
              </>
            )}

            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="tk-btn" disabled={busy} onClick={() => void runBatch()}>
                {busy
                  ? `Processing ${progress.done}/${progress.total}...`
                  : actionLabel ?? (files.length > 1 ? `Export ${files.length} images` : "Export image")}
              </button>
              <button
                type="button"
                className="tk-btn tk-btn-ghost"
                disabled={busy}
                onClick={() => {
                  setFiles([]);
                  setResults([]);
                  setErrorMsg("");
                }}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {busy && <ProgressBar value={progress.done} max={Math.max(1, progress.total)} />}
      {errorMsg && (
        <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0, fontWeight: 600 }}>
          {errorMsg}
        </p>
      )}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Ready ({results.length})</strong>
            {results.length > 1 && (
              <button type="button" className="tk-btn" onClick={() => void downloadZip()}>
                Download all (.zip)
              </button>
            )}
          </div>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {results.map((r) => (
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
                <div style={{ display: "grid", gap: "0.15rem" }}>
                  <strong style={{ fontSize: "0.9rem" }}>{r.outputName}</strong>
                  <span className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                    {r.outWidth} x {r.outHeight} px | {formatBytes(r.beforeBytes)} to {formatBytes(r.afterBytes)}
                  </span>
                </div>
                <button
                  type="button"
                  className="tk-btn"
                  style={{ minHeight: "36px" }}
                  onClick={() => {
                    downloadBlob(r.blob, r.outputName);
                    trackEvent("tool_download", { tool: toolSlug, type: "single" });
                  }}
                >
                  Download
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

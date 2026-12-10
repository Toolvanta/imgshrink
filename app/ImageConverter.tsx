"use client";

import { useEffect, useRef, useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, safeStorage, trackEvent, uniqueNames } from "#shared/core";
import { Field, FileDrop, ProgressBar, Select, Slider, Toggle } from "#shared/ui";
import { extForMime, type OutputMime } from "../lib/encodeCanvas";

const SETTINGS_KEY = "imgshrink:converter:settings";

type QueuedFile = {
  id: string;
  file: File;
  overrideMime: "" | OutputMime;
};

type ConvertedItem = {
  id: string;
  inputName: string;
  outputName: string;
  detectedFormat: string;
  beforeBytes: number;
  afterBytes: number;
  w: number;
  h: number;
  blob: Blob;
};

export function ImageConverter() {
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [mime, setMime] = useState<OutputMime>("image/jpeg");
  const [quality, setQuality] = useState(88);
  const [fillBg, setFillBg] = useState("#ffffff");
  const [keepExif, setKeepExif] = useState(false);
  const [avifOk, setAvifOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<ConvertedItem[]>([]);
  const [err, setErr] = useState("");
  const loadedPrefs = useRef(false);

  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    c.toBlob((b) => {
      if (b?.type === "image/avif") setAvifOk(true);
    }, "image/avif", 0.8);
    if (!loadedPrefs.current) {
      loadedPrefs.current = true;
      const raw = safeStorage.get(SETTINGS_KEY);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as { mime?: OutputMime; quality?: number; keepExif?: boolean; fillBg?: string };
          queueMicrotask(() => {
            if (saved.mime) setMime(saved.mime);
            if (typeof saved.quality === "number") setQuality(saved.quality);
            if (typeof saved.keepExif === "boolean") setKeepExif(saved.keepExif);
            if (saved.fillBg) setFillBg(saved.fillBg);
          });
        } catch {
          // ignore malformed saved JSON
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!loadedPrefs.current) return;
    safeStorage.set(SETTINGS_KEY, JSON.stringify({ mime, quality, keepExif, fillBg }));
  }, [fillBg, keepExif, mime, quality]);

  const onDrop = (incoming: File[]) => {
    if (!incoming.length) return;
    setQueue((prev) => [
      ...prev,
      ...incoming.map((f, idx) => ({ id: `${Date.now()}-${prev.length + idx}-${f.name}`, file: f, overrideMime: "" as const })),
    ]);
    setResults([]);
    setErr("");
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= queue.length) return;
    setQueue((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const formatOptions = [
    { value: "image/jpeg", label: "JPG (smaller photos)" },
    { value: "image/png", label: "PNG (lossless + transparency)" },
    { value: "image/webp", label: "WebP (modern compact web)" },
    ...(avifOk ? [{ value: "image/avif", label: "AVIF (next-gen browser native)" }] : []),
    { value: "image/bmp", label: "BMP (24-bit Windows bitmap)" },
    { value: "image/x-icon", label: "ICO (multi-size 16-256px favicon)" },
  ];

  const convertAll = async () => {
    if (!queue.length) return;
    setBusy(true);
    setErr("");
    setResults([]);
    setProg({ done: 0, total: queue.length });
    trackEvent("tool_start", { tool: "image-converter" });
    const started = performance.now();

    const rawNames = queue.map((q) => {
      const targetMime = q.overrideMime || mime;
      return replaceExtension(q.file.name, extForMime(targetMime));
    });
    const outNames = uniqueNames(rawNames);
    const out: ConvertedItem[] = [];

    try {
      const [{ decodeUniversalImage }, { canvasToEncodedBlob }, exifMod] = await Promise.all([
        import("../lib/universalDecode"),
        import("../lib/encodeCanvas"),
        keepExif ? import("../lib/exifCopy") : Promise.resolve(null),
      ]);
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        const targetMime = item.overrideMime || mime;
        const dec = await decodeUniversalImage(item.file);
        try {
          const c = document.createElement("canvas");
          c.width = dec.width;
          c.height = dec.height;
          const ctx = c.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.drawImage(dec.source, 0, 0);

          let blob = await canvasToEncodedBlob(c, targetMime, quality / 100, fillBg);
          if (exifMod && targetMime === "image/jpeg" && /jpe?g$/i.test(item.file.name)) {
            const origBytes = new Uint8Array(await item.file.arrayBuffer());
            const segs = exifMod.extractJpegMetadataSegments(origBytes);
            if (segs.length) {
              const newBytes = new Uint8Array(await blob.arrayBuffer());
              blob = new Blob([new Uint8Array(exifMod.injectJpegMetadataSegments(newBytes, segs))], { type: "image/jpeg" });
            }
          }

          out.push({
            id: item.id,
            inputName: item.file.name,
            outputName: outNames[i],
            detectedFormat: dec.detectedFormat,
            beforeBytes: item.file.size,
            afterBytes: blob.size,
            w: dec.width,
            h: dec.height,
            blob,
          });
        } finally {
          dec.cleanup();
        }
        setProg({ done: i + 1, total: queue.length });
      }
      setResults(out);
      trackEvent("tool_complete", {
        tool: "image-converter",
        file_count: out.length,
        duration_ms: Math.round(performance.now() - started),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Conversion failed.";
      setErr(msg);
      trackEvent("tool_error", { tool: "image-converter", error_code: msg.slice(0, 60) });
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!results.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(results.map((r) => ({ name: r.outputName, blob: r.blob })));
    downloadBlob(zip, "converted-images.zip");
    trackEvent("tool_download", { tool: "image-converter", type: "zip" });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div
        style={{
          display: "grid",
          gap: "0.75rem",
          padding: "0.9rem",
          border: "1px solid var(--tk-border)",
          borderRadius: "var(--tk-radius)",
          background: "var(--tk-surface)",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.75rem" }}>
          <Select label="Convert all to format" value={mime} options={formatOptions} onChange={(v) => setMime(v as OutputMime)} />
          {(mime === "image/jpeg" || mime === "image/webp" || mime === "image/avif") && (
            <Slider label="Encoding quality" unit="%" min={25} max={100} value={quality} onChange={setQuality} />
          )}
          <Field label="Flat fill (when saving JPG/BMP)">
            <input type="color" value={fillBg} onChange={(e) => setFillBg(e.target.value)} style={{ width: "100%", height: "38px" }} />
          </Field>
        </div>
        <Toggle
          label="Keep EXIF camera metadata & ICC color profile when converting JPG to JPG (resets orientation cleanly)"
          checked={keepExif}
          onChange={setKeepExif}
        />
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp,.ico,.tif,.tiff,.svg,.avif"
        label="Drop images to convert (PNG, JPG, WebP, HEIC, AVIF, BMP, ICO, SVG, TIFF)"
        hint="Files decode cleanly on your device; HEIC loads an offline WASM decoder only if dropped."
        onFiles={onDrop}
      />

      {queue.length > 0 && (
        <div style={{ display: "grid", gap: "0.55rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Queued ({queue.length})</strong>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="tk-btn" disabled={busy} onClick={() => void convertAll()}>
                {busy ? `Converting ${prog.done}/${prog.total}...` : `Convert ${queue.length} file${queue.length === 1 ? "" : "s"}`}
              </button>
              <button
                type="button"
                className="tk-btn tk-btn-ghost"
                disabled={busy}
                onClick={() => {
                  setQueue([]);
                  setResults([]);
                  setErr("");
                }}
              >
                Clear
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gap: "0.4rem", maxHeight: "250px", overflowY: "auto" }}>
            {queue.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.45rem 0.7rem",
                  border: "1px solid var(--tk-border)",
                  borderRadius: "var(--tk-radius-sm)",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "0.875rem" }}>
                  <strong>{q.file.name}</strong> <span className="tk-muted">({formatBytes(q.file.size)})</span>
                </span>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <select
                    aria-label={`Format override for ${q.file.name}`}
                    value={q.overrideMime}
                    onChange={(e) => {
                      const v = e.target.value as "" | OutputMime;
                      setQueue((prev) => prev.map((x) => (x.id === q.id ? { ...x, overrideMime: v } : x)));
                    }}
                    style={{ fontSize: "0.8rem", padding: "0.2rem 0.4rem" }}
                  >
                    <option value="">Default ({extForMime(mime).toUpperCase()})</option>
                    {formatOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {extForMime(o.value as OutputMime).toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="tk-btn tk-btn-ghost" style={{ minHeight: "28px", padding: "0 0.45rem" }} disabled={idx === 0} onClick={() => moveItem(idx, -1)} aria-label="Move up">
                    Up
                  </button>
                  <button type="button" className="tk-btn tk-btn-ghost" style={{ minHeight: "28px", padding: "0 0.45rem" }} disabled={idx === queue.length - 1} onClick={() => moveItem(idx, 1)} aria-label="Move down">
                    Down
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {busy && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} />}
      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.65rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Converted ({results.length})</strong>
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
                padding: "0.65rem 0.85rem",
                border: "1px solid var(--tk-border)",
                borderRadius: "var(--tk-radius)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <strong>{r.outputName}</strong>
                <div className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                  {r.detectedFormat} {r.w} x {r.h} px | {formatBytes(r.beforeBytes)} to {formatBytes(r.afterBytes)}
                </div>
              </div>
              <button
                type="button"
                className="tk-btn"
                onClick={() => {
                  downloadBlob(r.blob, r.outputName);
                  trackEvent("tool_download", { tool: "image-converter", type: "single" });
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

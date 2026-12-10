"use client";

import { useState } from "react";
import { downloadBlob, formatBytes, replaceExtension, trackEvent, uniqueNames } from "#shared/core";
import { Field, FileDrop, ProgressBar, Select } from "#shared/ui";
import { decodeUniversalImage } from "../../lib/universalDecode";
import { searchTargetRange } from "../../lib/sizingRange";

type FormPreset = {
  id: string;
  label: string;
  w: number;
  h: number;
  minKb: number;
  maxKb: number;
};

const FORM_PRESETS: FormPreset[] = [
  { id: "exam-350x450", label: "Govt / Exam Portrait (350 x 450 px, 20 to 50 KB)", w: 350, h: 450, minKb: 20, maxKb: 50 },
  { id: "ssc-200x230", label: "Standard Form Box (200 x 230 px, 20 to 50 KB)", w: 200, h: 230, minKb: 20, maxKb: 50 },
  { id: "passport-413x531", label: "35 x 45 mm at 300 DPI (413 x 531 px, 20 to 100 KB)", w: 413, h: 531, minKb: 20, maxKb: 100 },
  { id: "us-visa-600", label: "US Visa / 2x2 in (600 x 600 px, under 240 KB)", w: 600, h: 600, minKb: 30, maxKb: 240 },
  { id: "square-300", label: "University Square (300 x 300 px, 15 to 50 KB)", w: 300, h: 300, minKb: 15, maxKb: 50 },
  { id: "custom", label: "Custom pixels and KB range", w: 400, h: 500, minKb: 20, maxKb: 50 },
];

type FormOut = {
  name: string;
  origBytes: number;
  outBytes: number;
  w: number;
  h: number;
  status: string;
  note: string;
  blob: Blob;
  url: string;
};

export function FormPhotoKbTool() {
  const [presetId, setPresetId] = useState("exam-350x450");
  const [w, setW] = useState(350);
  const [h, setH] = useState(450);
  const [minKb, setMinKb] = useState(20);
  const [maxKb, setMaxKb] = useState(50);
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<FormOut[]>([]);

  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = FORM_PRESETS.find((x) => x.id === id);
    if (p && id !== "custom") {
      setW(p.w);
      setH(p.h);
      setMinKb(p.minKb);
      setMaxKb(p.maxKb);
    }
  };

  const runFiles = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setProg({ done: 0, total: files.length });
    trackEvent("tool_start", { tool: "photo-kb-size-for-forms" });
    const started = performance.now();
    const names = uniqueNames(files.map((f) => replaceExtension(f.name, "jpg")));
    const next: FormOut[] = [];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const dec = await decodeUniversalImage(f);
      try {
        const res = await searchTargetRange(
          async (q, scale) => {
            const cw = Math.max(80, Math.round(w * scale));
            const ch = Math.max(80, Math.round(h * scale));
            const c = document.createElement("canvas");
            c.width = cw;
            c.height = ch;
            const ctx = c.getContext("2d");
            if (!ctx) throw new Error("Canvas unavailable");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cw, ch);

            const sxScale = fit === "cover" ? Math.max(cw / dec.width, ch / dec.height) : Math.min(cw / dec.width, ch / dec.height);
            const dw = dec.width * sxScale;
            const dh = dec.height * sxScale;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(dec.source, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
            return await new Promise<Blob>((resolve, reject) =>
              c.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode error"))), "image/jpeg", q),
            );
          },
          maxKb * 1024,
          minKb * 1024,
        );
        next.push({
          name: names[i],
          origBytes: f.size,
          outBytes: res.blob.size,
          w: Math.max(80, Math.round(w * res.scale)),
          h: Math.max(80, Math.round(h * res.scale)),
          status: res.status,
          note: res.note,
          blob: res.blob,
          url: URL.createObjectURL(res.blob),
        });
      } finally {
        dec.cleanup();
      }
      setProg({ done: i + 1, total: files.length });
    }
    setResults(next);
    setBusy(false);
    trackEvent("tool_complete", { tool: "photo-kb-size-for-forms", file_count: next.length, duration_ms: Math.round(performance.now() - started) });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Portal requirement preset"
          value={presetId}
          options={FORM_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          onChange={applyPreset}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.65rem" }}>
          <Field label="Width (px)">
            <input type="number" min={60} max={2400} value={w} onChange={(e) => { setPresetId("custom"); setW(Number(e.target.value) || 300); }} />
          </Field>
          <Field label="Height (px)">
            <input type="number" min={60} max={2400} value={h} onChange={(e) => { setPresetId("custom"); setH(Number(e.target.value) || 400); }} />
          </Field>
          <Field label="Min KB (optional)">
            <input type="number" min={0} max={500} value={minKb} onChange={(e) => { setPresetId("custom"); setMinKb(Number(e.target.value) || 0); }} />
          </Field>
          <Field label="Max KB">
            <input type="number" min={5} max={2000} value={maxKb} onChange={(e) => { setPresetId("custom"); setMaxKb(Math.max(5, Number(e.target.value) || 50)); }} />
          </Field>
        </div>
        <Select
          label="Framing"
          value={fit}
          options={[
            { value: "cover", label: "Fill frame cleanly (centered crop)" },
            { value: "contain", label: "Keep entire image inside white frame" },
          ]}
          onChange={(v) => setFit(v as "cover" | "contain")}
        />
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp,.tiff"
        label="Drop your photo to fit exact portal pixels and KB"
        hint="Outputs clean portal-ready JPG locally."
        onFiles={(fs) => void runFiles(fs)}
      />

      {busy && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} />}

      {results.length > 0 && (
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {results.map((r, idx) => (
            <div
              key={`${r.name}-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.75rem",
                border: "1px solid var(--tk-border)",
                borderRadius: "var(--tk-radius)",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <img src={r.url} alt={r.name} style={{ width: "54px", height: "64px", objectFit: "cover", borderRadius: "6px", border: "1px solid var(--tk-border)" }} />
                <div style={{ display: "grid", gap: "0.15rem" }}>
                  <strong>{r.name}</strong>
                  <span className="tk-muted" style={{ fontSize: "0.8125rem" }}>
                    {r.w} x {r.h} px | {formatBytes(r.origBytes)} to <strong>{formatBytes(r.outBytes)}</strong> ({r.status === "hit" ? "Pass" : r.status})
                  </span>
                  <small className="tk-muted">{r.note}</small>
                </div>
              </div>
              <button
                type="button"
                className="tk-btn"
                onClick={() => {
                  downloadBlob(r.blob, r.name);
                  trackEvent("tool_download", { tool: "photo-kb-size-for-forms", type: "single" });
                }}
              >
                Download JPG
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

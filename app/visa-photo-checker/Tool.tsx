"use client";

import Link from "next/link";
import { useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { FileDrop, Select } from "#shared/ui";
import { EXTRA_VISA_PRESETS } from "../../lib/presetsExtra";
import { decodeUniversalImage } from "../../lib/universalDecode";

type CheckRow = { label: string; status: "pass" | "warn" | "fail"; detail: string };

export function VisaCheckerTool() {
  const [presetId, setPresetId] = useState(EXTRA_VISA_PRESETS[0].id);
  const [rows, setRows] = useState<CheckRow[]>([]);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileMeta, setFileMeta] = useState("");

  const preset = EXTRA_VISA_PRESETS.find((p) => p.id === presetId) ?? EXTRA_VISA_PRESETS[0];

  const inspectPhoto = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    trackEvent("tool_start", { tool: "visa-photo-checker" });
    const dec = await decodeUniversalImage(file);
    try {
      const c = document.createElement("canvas");
      c.width = dec.width;
      c.height = dec.height;
      const ctx = c.getContext("2d");
      let avgEdgeLuma = 255;
      if (ctx) {
        ctx.drawImage(dec.source, 0, 0);
        const { data } = ctx.getImageData(0, 0, dec.width, dec.height);
        // Sample top & upper-corner background strip
        let sum = 0;
        let count = 0;
        const stepX = Math.max(1, Math.floor(dec.width / 40));
        const maxY = Math.max(4, Math.floor(dec.height * 0.12));
        for (let y = 0; y < maxY; y += 2) {
          for (let x = 0; x < dec.width; x += stepX) {
            if (x > dec.width * 0.25 && x < dec.width * 0.75 && y > dec.height * 0.05) continue;
            const i = (y * dec.width + x) * 4;
            sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            count++;
          }
        }
        avgEdgeLuma = count > 0 ? Math.round(sum / count) : 255;
      }

      const targetRatio = preset.widthMm / preset.heightMm;
      const actualRatio = dec.width / dec.height;
      const ratioDiff = Math.abs(targetRatio - actualRatio) / targetRatio;
      const minW300 = Math.round((preset.widthMm / 25.4) * 300);
      const minH300 = Math.round((preset.heightMm / 25.4) * 300);
      const kb = file.size / 1024;
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

      const checks: CheckRow[] = [
        {
          label: "Format compatibility",
          status: ext === "jpg" || ext === "jpeg" ? "pass" : "warn",
          detail: ext === "jpg" || ext === "jpeg" ? "JPEG format accepted by portals." : `File is .${ext}; convert to .jpg if portal strictly requires JPEG.`,
        },
        {
          label: `Aspect ratio (${preset.widthMm} x ${preset.heightMm} mm)`,
          status: ratioDiff < 0.04 ? "pass" : ratioDiff < 0.12 ? "warn" : "fail",
          detail: `${dec.width} x ${dec.height} px (ratio ${actualRatio.toFixed(2)} vs target ${targetRatio.toFixed(2)}).`,
        },
        {
          label: "Resolution & 300 DPI print readiness",
          status: dec.width >= minW300 && dec.height >= minH300 ? "pass" : dec.width >= 350 ? "warn" : "fail",
          detail: `${dec.width} x ${dec.height} px (300 DPI ideal: ${minW300} x ${minH300} px).`,
        },
        {
          label: preset.maxKb ? `File size limit (max ${preset.maxKb} KB)` : "File weight check",
          status: preset.maxKb ? (kb <= preset.maxKb ? "pass" : "fail") : kb <= 10240 ? "pass" : "warn",
          detail: `${formatBytes(file.size)} (${kb.toFixed(1)} KB).`,
        },
        {
          label: "Corner background brightness",
          status: avgEdgeLuma >= 210 ? "pass" : avgEdgeLuma >= 170 ? "warn" : "fail",
          detail: `Average corner luminance ${avgEdgeLuma}/255 (210+ recommended for clean white/off-white backdrops).`,
        },
      ];

      setRows(checks);
      setFileMeta(`${file.name} (${dec.width} x ${dec.height} px, ${formatBytes(file.size)})`);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      trackEvent("tool_complete", { tool: "visa-photo-checker", file_count: 1, duration_ms: 35 });
    } finally {
      dec.cleanup();
    }
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Country & document standard"
          value={presetId}
          options={EXTRA_VISA_PRESETS.map((p) => ({ value: p.id, label: `${p.country} - ${p.document}` }))}
          onChange={setPresetId}
        />
        <p className="tk-muted" style={{ margin: 0, fontSize: "0.875rem" }}>
          Rule: <strong>{preset.widthMm} x {preset.heightMm} mm</strong> | Head ratio: {preset.headPctLabel}
          {preset.maxKb ? ` | Max ${preset.maxKb} KB` : ""} | Official source:{" "}
          <a href={preset.sourceUrl} target="_blank" rel="noopener noreferrer">
            {preset.sourceLabel}
          </a>
        </p>
      </div>

      <FileDrop
        accept="image/*,.heic,.heif,.bmp"
        multiple={false}
        label="Drop your ID or visa photo to run local compliance checks"
        hint="Inspects dimensions, aspect ratio, KB size, and background tone locally."
        onFiles={(fs) => void inspectPhoto(fs)}
      />

      {rows.length > 0 && (
        <div className="is-studio-split">
          <div style={{ display: "grid", gap: "0.65rem" }}>
            {previewUrl && (
              <img src={previewUrl} alt="Checked visa photo" style={{ maxWidth: "240px", maxHeight: "300px", borderRadius: "var(--tk-radius)", border: "1px solid var(--tk-border)" }} />
            )}
            <small className="tk-muted">{fileMeta}</small>
          </div>
          <div style={{ display: "grid", gap: "0.55rem" }}>
            {rows.map((r) => (
              <div
                key={r.label}
                style={{
                  padding: "0.75rem",
                  border: "1px solid var(--tk-border)",
                  borderRadius: "var(--tk-radius-sm)",
                  borderInlineStart: `4px solid ${r.status === "pass" ? "#16a34a" : r.status === "warn" ? "#d97706" : "#dc2626"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <strong>{r.label}</strong>
                  <span style={{ textTransform: "uppercase", fontSize: "0.75rem", fontWeight: 700 }}>{r.status}</span>
                </div>
                <p className="tk-muted" style={{ margin: "0.25rem 0 0", fontSize: "0.85rem" }}>{r.detail}</p>
              </div>
            ))}
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", paddingTop: "0.35rem" }}>
              <Link href="/passport-and-id-photo-maker/" className="tk-btn tk-btn-ghost">
                Fix crop &amp; background
              </Link>
              <Link href="/photo-kb-size-for-forms/" className="tk-btn tk-btn-ghost">
                Shrink to KB cap
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

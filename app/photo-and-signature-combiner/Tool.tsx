"use client";

import { useState } from "react";
import { downloadBlob, formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop, Select, Toggle } from "#shared/ui";
import { decodeUniversalImage } from "../../lib/universalDecode";
import { cleanSignatureRgba } from "../../lib/pixelOps";
import { searchTargetRange } from "../../lib/sizingRange";

export function PhotoSignatureCombinerTool() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [sig, setSig] = useState<File | null>(null);
  const [layout, setLayout] = useState<"vertical" | "side">("vertical");
  const [cleanSig, setCleanSig] = useState(true);
  const [footerText, setFooterText] = useState("");
  const [maxKb, setMaxKb] = useState(80);
  const [out, setOut] = useState<{ blob: Blob; url: string; w: number; h: number } | null>(null);
  const [err, setErr] = useState("");

  const combine = async () => {
    if (!photo || !sig) {
      setErr("Drop both a portrait photo and a signature image first.");
      return;
    }
    setErr("");
    trackEvent("tool_start", { tool: "photo-and-signature-combiner" });
    try {
      const [decP, decS] = await Promise.all([decodeUniversalImage(photo), decodeUniversalImage(sig)]);
      try {
        const w = layout === "vertical" ? 350 : 620;
        const photoH = layout === "vertical" ? 430 : 360;
        const sigH = layout === "vertical" ? 130 : 360;
        const footerH = footerText.trim() ? 44 : 0;
        const h = layout === "vertical" ? photoH + sigH + footerH : Math.max(photoH, sigH) + footerH;

        const sigC = document.createElement("canvas");
        sigC.width = decS.width;
        sigC.height = decS.height;
        const sctx = sigC.getContext("2d");
        if (sctx) {
          sctx.fillStyle = "#ffffff";
          sctx.fillRect(0, 0, sigC.width, sigC.height);
          sctx.drawImage(decS.source, 0, 0);
          if (cleanSig) {
            const d = sctx.getImageData(0, 0, sigC.width, sigC.height);
            const cleaned = cleanSignatureRgba(d.data, sigC.width, sigC.height, 185, 1.6);
            sctx.putImageData(new ImageData(new Uint8ClampedArray(cleaned), sigC.width, sigC.height), 0, 0);
          }
        }

        const res = await searchTargetRange(
          async (q, scale) => {
            const cw = Math.round(w * scale);
            const ch = Math.round(h * scale);
            const c = document.createElement("canvas");
            c.width = cw;
            c.height = ch;
            const ctx = c.getContext("2d");
            if (!ctx) throw new Error("Canvas unavailable");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cw, ch);

            if (layout === "vertical") {
              const ph = Math.round(photoH * scale);
              const sh = Math.round(sigH * scale);
              const pScale = Math.max(cw / decP.width, ph / decP.height);
              ctx.save();
              ctx.beginPath();
              ctx.rect(0, 0, cw, ph);
              ctx.clip();
              ctx.drawImage(decP.source, (cw - decP.width * pScale) / 2, (ph - decP.height * pScale) / 2, decP.width * pScale, decP.height * pScale);
              ctx.restore();

              ctx.strokeStyle = "#d4d4d8";
              ctx.beginPath();
              ctx.moveTo(0, ph);
              ctx.lineTo(cw, ph);
              ctx.stroke();

              const sPad = Math.round(10 * scale);
              const sScale = Math.min((cw - sPad * 2) / decS.width, (sh - sPad * 2) / decS.height);
              ctx.drawImage(sigC, (cw - decS.width * sScale) / 2, ph + (sh - decS.height * sScale) / 2, decS.width * sScale, decS.height * sScale);
            } else {
              const half = Math.floor(cw / 2);
              const boxH = Math.round(photoH * scale);
              const pScale = Math.max(half / decP.width, boxH / decP.height);
              ctx.save();
              ctx.beginPath();
              ctx.rect(0, 0, half, boxH);
              ctx.clip();
              ctx.drawImage(decP.source, (half - decP.width * pScale) / 2, (boxH - decP.height * pScale) / 2, decP.width * pScale, decP.height * pScale);
              ctx.restore();

              const sScale = Math.min((half - 20 * scale) / decS.width, (boxH - 20 * scale) / decS.height);
              ctx.drawImage(sigC, half + (half - decS.width * sScale) / 2, (boxH - decS.height * sScale) / 2, decS.width * sScale, decS.height * sScale);
            }

            if (footerText.trim() && footerH > 0) {
              const fh = Math.round(footerH * scale);
              ctx.fillStyle = "#f4f4f5";
              ctx.fillRect(0, ch - fh, cw, fh);
              ctx.fillStyle = "#18181b";
              ctx.font = `600 ${Math.max(11, Math.round(14 * scale))}px Onest, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(footerText.trim(), cw / 2, ch - fh / 2);
            }

            return await new Promise<Blob>((resolve, reject) =>
              c.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode error"))), "image/jpeg", q),
            );
          },
          maxKb * 1024,
          0,
        );

        const nextUrl = URL.createObjectURL(res.blob);
        setOut({
          blob: res.blob,
          url: nextUrl,
          w: Math.round(w * res.scale),
          h: Math.round(h * res.scale),
        });
        trackEvent("tool_complete", { tool: "photo-and-signature-combiner", file_count: 1, duration_ms: 60 });
      } finally {
        decP.cleanup();
        decS.cleanup();
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not combine files.");
    }
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" }}>
        <FileDrop
          accept="image/*,.heic,.heif,.bmp"
          multiple={false}
          label={photo ? `Photo: ${photo.name}` : "1. Drop ID portrait photo"}
          hint="Portrait headshot"
          onFiles={(fs) => setPhoto(fs[0] ?? null)}
        />
        <FileDrop
          accept="image/*,.heic,.heif,.bmp"
          multiple={false}
          label={sig ? `Signature: ${sig.name}` : "2. Drop signature scan"}
          hint="Handwritten ink on paper"
          onFiles={(fs) => setSig(fs[0] ?? null)}
        />
      </div>

      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <Select
          label="Sheet layout"
          value={layout}
          options={[
            { value: "vertical", label: "Stacked vertically (Photo above Signature)" },
            { value: "side", label: "Side by side (Photo left, Signature right)" },
          ]}
          onChange={(v) => setLayout(v as "vertical" | "side")}
        />
        <Toggle label="Whiten paper background on signature" checked={cleanSig} onChange={setCleanSig} />
        <Field label="Optional Name / Date footer stamp">
          <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} placeholder="e.g. Ayesha Khan | 2026-12-05" />
        </Field>
        <Field label="Max file size (KB)">
          <input type="number" min={10} max={500} value={maxKb} onChange={(e) => setMaxKb(Math.max(10, Number(e.target.value) || 80))} />
        </Field>
        <button type="button" className="tk-btn" onClick={() => void combine()}>
          Combine Photo &amp; Signature
        </button>
      </div>

      {err && <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>{err}</p>}

      {out && (
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)" }}>
          <img src={out.url} alt="Combined photo and signature" style={{ maxWidth: "200px", maxHeight: "260px", border: "1px solid var(--tk-border)" }} />
          <div style={{ display: "grid", gap: "0.45rem" }}>
            <strong>photo-and-signature.jpg</strong>
            <span className="tk-muted">
              {out.w} x {out.h} px | {formatBytes(out.blob.size)}
            </span>
            <button
              type="button"
              className="tk-btn"
              onClick={() => {
                downloadBlob(out.blob, "photo-and-signature.jpg");
                trackEvent("tool_download", { tool: "photo-and-signature-combiner", type: "single" });
              }}
            >
              Download combined JPG
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

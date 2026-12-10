"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileDrop, FileResults, Select, Slider, Toggle, useClipboard, useFileJobs, useLocalState } from "#shared/ui";
import { formatBytes } from "#shared/core";
import type { OutputType } from "../../lib/resizecrop/browser";
import { ANCHORS, defaultDpi, pxToUnit, roundTo, unitToPx, type Anchor, type Unit } from "../../lib/resizecrop/geometry";
import { RESIZE_DEFAULTS, SIZE_PRESETS, paramsToSettings, planResize, printSize, settingsToParams, type ResizeSettings } from "../../lib/resizecrop/resizePlan";
import { ColorField, FormatControls, Note, NumberField, ResultActions, Seg } from "../_components/resizecrop/controls";
import { useDelayedEffect, useLoadedImage, useObjectUrl } from "../_components/resizecrop/hooks";

const ACCEPT = "image/*";
const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const sameFormat = (f: Blob): OutputType => (f.type === "image/png" || f.type === "image/webp" ? f.type : "image/jpeg");

const ANCHOR_NAMES: Record<Anchor, string> = {
  tl: "top left",
  tc: "top",
  tr: "top right",
  ml: "left",
  mc: "centre",
  mr: "right",
  bl: "bottom left",
  bc: "bottom",
  br: "bottom right",
};

export function Workspace() {
  const [saved, setSaved] = useLocalState<ResizeSettings>("rc.resize.v1", RESIZE_DEFAULTS);
  const s = useMemo<ResizeSettings>(() => ({ ...RESIZE_DEFAULTS, ...saved }), [saved]);
  const { jobs, results, progress, add, clear, reset, run, cancel, busy } = useFileJobs();
  const first = jobs[0]?.file ?? null;
  const img = useLoadedImage(first);
  const iw = img.loaded?.width ?? 0;
  const ih = img.loaded?.height ?? 0;
  const { copy, copied } = useClipboard();
  const previewRef = useRef<HTMLDivElement>(null);
  const [estimate, setEstimate] = useState<number | null>(null);

  const update = (patch: Partial<ResizeSettings>) => {
    setSaved({ ...s, ...patch });
    reset();
  };

  // Settings from a shared link win over saved ones, once.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ([...params.keys()].length) {
      setSaved(paramsToSettings(params, { ...RESIZE_DEFAULTS, ...saved }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = useMemo(() => planResize(s, iw || 1, ih || 1), [s, iw, ih]);
  const planKey = `${plan.w}x${plan.h}|${plan.fit}`;

  // Live preview (small) and estimated output size.
  useDelayedEffect(() => {
    const host = previewRef.current;
    const loaded = img.loaded;
    if (!host) return undefined;
    if (!loaded || !plan.ok) {
      host.replaceChildren();
      return undefined;
    }
    let cancelled = false;
    const k = Math.min(1, 480 / Math.max(plan.w, plan.h));
    const tw = Math.max(1, Math.round(plan.w * k));
    const th = Math.max(1, Math.round(plan.h * k));
    const type = s.format === "same" ? sameFormat(first as File) : s.format;
    Promise.all([import("../../lib/resizecrop/render"), import("../../lib/resizecrop/browser")])
      .then(async ([{ flatten, renderFit }, { encodeCanvas }]) => {
        if (cancelled) return;
        const c = await renderFit(loaded.bitmap, tw, th, { method: "bilinear", sharpen: 0, fit: plan.fit, anchor: s.anchor, bg: s.bg, bgColor: s.bgColor });
        if (cancelled) return;
        host.replaceChildren(c);
        const flat = type === "image/jpeg" ? flatten(c, s.bgColor) : c;
        const blob = await encodeCanvas(flat, type, s.quality);
        if (!cancelled) setEstimate(Math.round(blob.size * ((plan.w * plan.h) / (tw * th))));
      })
      .catch(() => {
        if (!cancelled) setEstimate(null);
      });
    return () => {
      cancelled = true;
    };
  }, [img.loaded, planKey, plan.ok, s.anchor, s.bg, s.bgColor, s.format, s.quality], 150);

  const fmt = (v: number) => (s.unit === "px" ? Math.round(v) : roundTo(v, 2));
  const linkTo = (driver: "w" | "h", v: number | "", lock = s.lockAspect): Partial<ResizeSettings> => {
    const patch: Partial<ResizeSettings> = driver === "w" ? { w: v, driver } : { h: v, driver };
    if (lock && v !== "" && iw && ih) {
      if (driver === "w") patch.h = fmt((v * ih) / iw);
      else patch.w = fmt((v * iw) / ih);
    }
    return patch;
  };
  const changeUnit = (unit: Unit) => {
    const oldDpi = Number(s.dpi) || defaultDpi(s.unit);
    const dpi = oldDpi === defaultDpi(s.unit) ? defaultDpi(unit) : oldDpi;
    const conv = (v: number | "") => (v === "" ? v : unit === "px" ? Math.round(pxToUnit(unitToPx(v, s.unit, oldDpi), "px", dpi)) : roundTo(pxToUnit(unitToPx(v, s.unit, oldDpi), unit, dpi), 2));
    update({ unit, dpi, w: conv(s.w), h: conv(s.h) });
  };

  const process = async (file: File, signal: AbortSignal) => {
    const [{ encodeCanvas, loadBitmap }, { flatten, guardMemory, renderFit }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/render"),
    ]);
    const { bitmap, width, height } = await loadBitmap(file);
    try {
      const p = planResize(s, width, height);
      if (!p.ok) throw new Error(p.error ?? "Invalid size");
      guardMemory(p.w, p.h);
      const type = s.format === "same" ? sameFormat(file) : s.format;
      let canvas = await renderFit(bitmap, p.w, p.h, { method: s.method, sharpen: s.sharpen, signal, fit: p.fit, anchor: s.anchor, bg: s.bg, bgColor: s.bgColor });
      if (type === "image/jpeg") canvas = flatten(canvas, s.bgColor);
      const blob = await encodeCanvas(canvas, type, s.quality, p.dpi);
      const dot = file.name.lastIndexOf(".");
      const base = dot > 0 ? file.name.slice(0, dot) : file.name;
      return { blob, name: `${base}-${p.w}x${p.h}.${EXT[type]}`, note: `${p.w} × ${p.h}${p.upscale ? " · enlarged, may look soft" : ""}` };
    } finally {
      bitmap.close();
    }
  };

  const only = results.length === 1 && results[0].blob ? results[0] : null;
  const onlyUrl = useObjectUrl(only?.blob);
  const shareLink = () => {
    const url = new URL(window.location.href);
    url.search = settingsToParams(s).toString();
    void copy(url.toString());
  };

  const showBox = s.mode === "exact" || s.mode === "box";
  const exactUnlocked = s.mode === "exact" && !s.lockAspect;

  return (
    <div className="rc-layout has-side">
      <div>
        <FileDrop accept={ACCEPT} onFiles={add} pasteFromClipboard label="Drop images to resize" hint="JPG, PNG, WebP, GIF, AVIF · many at once · files stay on your device" />
        {jobs.length > 0 && (
          <div className="rc-actions" style={{ marginTop: 16 }}>
            <button type="button" className="tk-btn" disabled={busy || !plan.ok} onClick={() => void run(process)}>
              {busy ? "Resizing…" : `Resize ${jobs.length} image${jobs.length > 1 ? "s" : ""}`}
            </button>
            <button type="button" className="tk-btn tk-btn-ghost" onClick={clear}>
              Remove all
            </button>
          </div>
        )}
        {img.error && <Note tone="warn">{img.error}</Note>}

        {first && img.loaded && (
          <div className="rc-compare" style={{ marginTop: 20 }}>
            <figure>
              <div className="rc-preview rc-checker">
                {img.url && <img src={img.url} alt="Original" />}
              </div>
              <figcaption>
                Before: {iw} × {ih} px · {formatBytes(first.size)}
              </figcaption>
            </figure>
            <figure>
              <div className="rc-preview rc-checker" ref={previewRef} aria-label="Preview of the resized image" />
              <figcaption aria-live="polite">
                {plan.ok ? `After: ${printSize(plan.w, plan.h, s.unit, plan.dpi)}${estimate ? ` · ≈ ${formatBytes(estimate)}` : ""}` : plan.error}
              </figcaption>
            </figure>
          </div>
        )}
        {plan.ok && plan.upscale && first && (
          <div style={{ marginTop: 12 }}>
            <Note tone="warn">
              The target is larger than the original, so the result will look soft. Try a smaller size, or an AI upscaler such as the one at{" "}
              <a href="https://photo-brain.netlify.app/">photo-brain</a>.
            </Note>
          </div>
        )}

        {only?.blob && onlyUrl && (
          <div style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0 }}>Result</h3>
            <div className="rc-preview rc-checker">
              <img src={onlyUrl} alt="Resized result" />
            </div>
            <div style={{ marginTop: 12 }}>
              <ResultActions blob={only.blob} name={only.name} />
            </div>
          </div>
        )}
        <FileResults items={results} zipName="resized-images.zip" busy={busy} progress={progress} onCancel={cancel} />
      </div>

      <div className="rc-side">
        <section className="rc-group" aria-label="Size">
          <h3>Size</h3>
          <Seg
            label="Mode"
            value={s.mode}
            onChange={(mode) => update({ mode })}
            options={[
              { value: "exact", label: "Exact" },
              { value: "percent", label: "Percent" },
              { value: "longest", label: "Longest side" },
              { value: "box", label: "Fit in box" },
            ]}
          />
          {showBox && (
            <>
              <div className="rc-fields-2">
                <NumberField label="Width" value={s.w} min={0} step="any" onChange={(v) => update(s.mode === "exact" ? linkTo("w", v) : { w: v })} />
                <NumberField label="Height" value={s.h} min={0} step="any" onChange={(v) => update(s.mode === "exact" ? linkTo("h", v) : { h: v })} />
              </div>
              <div className="rc-fields-2">
                <Select
                  label="Unit"
                  value={s.unit}
                  onChange={(u) => changeUnit(u as Unit)}
                  options={[
                    { value: "px", label: "Pixels" },
                    { value: "cm", label: "Centimetres" },
                    { value: "mm", label: "Millimetres" },
                    { value: "in", label: "Inches" },
                  ]}
                />
                <NumberField label="DPI" value={s.dpi} min={1} max={2400} onChange={(v) => update({ dpi: v })} hint="Written into the file" />
              </div>
              {s.mode === "exact" && (
                <Toggle
                  label="Lock aspect ratio"
                  checked={s.lockAspect}
                  onChange={(lockAspect) => update({ lockAspect, ...(lockAspect ? linkTo(s.driver, s.driver === "w" ? s.w : s.h, true) : {}) })}
                  hint="Off lets you set both sides and choose how to fit"
                />
              )}
              <div className="rc-seg" role="group" aria-label="Size presets">
                {SIZE_PRESETS.map((p) => (
                  <button key={p.label} type="button" onClick={() => update({ mode: "exact", unit: "px", dpi: 72, w: p.w, h: p.h, lockAspect: false })}>
                    {p.label}
                  </button>
                ))}
              </div>
            </>
          )}
          {s.mode === "percent" && <Slider label="Scale" value={Number(s.percent) || 100} min={10} max={400} unit="%" onChange={(percent) => update({ percent })} />}
          {s.mode === "longest" && <NumberField label="Longest side" value={s.longest} min={1} unit="px" onChange={(v) => update({ longest: v })} />}
        </section>

        {exactUnlocked && (
          <section className="rc-group" aria-label="Fit">
            <h3>When the shape differs</h3>
            <Seg
              label="Fit"
              value={s.fit}
              onChange={(fit) => update({ fit })}
              options={[
                { value: "cover", label: "Cover (crop)" },
                { value: "contain", label: "Contain (pad)" },
                { value: "stretch", label: "Stretch" },
              ]}
            />
            {s.fit === "cover" && (
              <div className="tk-field">
                <span className="tk-field-label" id="rc-anchor-label">
                  Keep this part
                </span>
                <div className="rc-anchor" role="group" aria-labelledby="rc-anchor-label">
                  {ANCHORS.map((a) => (
                    <button key={a} type="button" aria-pressed={s.anchor === a} aria-label={ANCHOR_NAMES[a]} onClick={() => update({ anchor: a })} />
                  ))}
                </div>
              </div>
            )}
            {s.fit === "contain" && (
              <>
                <Seg
                  label="Background"
                  value={s.bg}
                  onChange={(bg) => update({ bg })}
                  options={[
                    { value: "color", label: "Colour" },
                    { value: "transparent", label: "Transparent" },
                    { value: "blur", label: "Blurred" },
                  ]}
                />
                {s.bg === "color" && <ColorField label="Colour" value={s.bgColor} onChange={(bgColor) => update({ bgColor })} />}
                {s.bg === "transparent" && <p className="tk-muted">Transparent works with PNG and WebP. JPG is filled with {s.bgColor}.</p>}
              </>
            )}
            <Toggle label="Swap for portrait photos" checked={s.swapPortrait} onChange={(swapPortrait) => update({ swapPortrait })} hint="Portrait photos get the target turned upright in mixed batches" />
          </section>
        )}

        <section className="rc-group" aria-label="Output">
          <h3>Output</h3>
          <FormatControls format={s.format} quality={s.quality} onFormat={(format) => update({ format })} onQuality={(quality) => update({ quality })} />
          <Select
            label="Resampling"
            value={s.method}
            onChange={(method) => update({ method: method as ResizeSettings["method"] })}
            options={[
              { value: "lanczos", label: "Lanczos (best quality)" },
              { value: "bilinear", label: "Bilinear (fast)" },
              { value: "nearest", label: "Nearest (pixel art)" },
            ]}
          />
          <Slider label="Sharpen after resize" value={s.sharpen} min={0} max={100} onChange={(sharpen) => update({ sharpen })} hint="Unsharp mask, useful when shrinking a lot" />
        </section>
        <div className="rc-actions">
          <button type="button" className="tk-btn tk-btn-ghost" onClick={shareLink}>
            {copied ? "Link copied" : "Copy share link"}
          </button>
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setSaved(RESIZE_DEFAULTS)}>
            Reset settings
          </button>
        </div>
      </div>
    </div>
  );
}

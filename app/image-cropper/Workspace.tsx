"use client";

import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { FileDrop, FileResults, Slider, Toggle, useFileJobs, useLocalState } from "#shared/ui";
import type { OutputType } from "../../lib/resizecrop/browser";
import { RATIO_PRESETS, croppedName, defaultCrop, fromFraction, outputSize, resolveRatio, toFraction, withSide } from "../../lib/resizecrop/crop";
import type { CropShape } from "../../lib/resizecrop/cropRender";
import { applyRatio, clampRadius, clampRect, type Rect } from "../../lib/resizecrop/geometry";
import { ColorField, CommitNumber, FormatControls, Note, ResultActions, Seg, Thumb, type FormatChoice } from "../_components/resizecrop/controls";
import { useLoadedImage, useObjectUrl } from "../_components/resizecrop/hooks";

const LazyCropStage = lazy(() => import("../_components/resizecrop/CropStage").then((m) => ({ default: m.CropStage })));

const ACCEPT = "image/*";
const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const sameFormat = (f: Blob): OutputType => (f.type === "image/png" || f.type === "image/webp" ? f.type : "image/jpeg");
const cropOutputType = (chosen: "same" | OutputType, original: OutputType, shape: CropShape): OutputType =>
  chosen !== "same" ? chosen : shape === "rect" ? original : "image/png";

type Settings = {
  ratioId: string;
  custom: string;
  flip: boolean;
  shape: CropShape;
  radius: number;
  grid: boolean;
  format: FormatChoice;
  quality: number;
  bgColor: string;
  outW: number | "";
  outH: number | "";
  auto: "center" | "smart";
};

const DEFAULTS: Settings = {
  ratioId: "free",
  custom: "5:4",
  flip: false,
  shape: "rect",
  radius: 40,
  grid: true,
  format: "same",
  quality: 0.92,
  bgColor: "#ffffff",
  outW: "",
  outH: "",
  auto: "center",
};

type Hist = { past: Rect[]; future: Rect[]; last: number };

export function Workspace() {
  const [saved, setSaved] = useLocalState<Settings>("rc.crop.v1", DEFAULTS);
  const s = useMemo<Settings>(() => ({ ...DEFAULTS, ...saved }), [saved]);
  const { jobs, results, progress, add, remove, clear, reset, run, cancel, busy } = useFileJobs();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [crops, setCrops] = useState<Record<number, Rect>>({});
  const [shared, setShared] = useState<Rect | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [trim, setTrim] = useState(10);
  const [hist, setHist] = useState<Record<number, Hist>>({});

  const active = jobs.find((j) => j.id === activeId) ?? jobs[0] ?? null;
  const img = useLoadedImage(active?.file ?? null);
  const iw = img.loaded?.width ?? 0;
  const ih = img.loaded?.height ?? 0;
  const bounds = useMemo(() => ({ w: iw, h: ih }), [iw, ih]);
  const ratio = resolveRatio(s.ratioId, s.custom, s.flip);
  const rect: Rect | null = active && iw ? (crops[active.id] ?? (shared ? fromFraction(shared, bounds) : defaultCrop(bounds, ratio))) : null;

  const patch = (p: Partial<Settings>) => {
    setSaved({ ...s, ...p });
    reset();
  };

  const setRect = useCallback(
    (r: Rect) => {
      if (!active || !rect) return;
      const id = active.id;
      const now = Date.now();
      setHist((all) => {
        const h = all[id] ?? { past: [], future: [], last: 0 };
        // Drags fire many changes: only record a step when the last one was a moment ago.
        const record = now - h.last > 500;
        return { ...all, [id]: { past: record ? [...h.past, rect].slice(-100) : h.past, future: record ? [] : h.future, last: now } };
      });
      setCrops((c) => ({ ...c, [id]: r }));
      setShared(null);
      reset();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, rect],
  );

  const undo = () => {
    if (!active || !rect) return;
    const h = hist[active.id];
    const prev = h?.past[h.past.length - 1];
    if (!h || !prev) return;
    setHist({ ...hist, [active.id]: { past: h.past.slice(0, -1), future: [...h.future, rect], last: 0 } });
    setCrops((c) => ({ ...c, [active.id]: prev }));
  };
  const redo = () => {
    if (!active || !rect) return;
    const h = hist[active.id];
    const next = h?.future[h.future.length - 1];
    if (!h || !next) return;
    setHist({ ...hist, [active.id]: { past: [...h.past, rect], future: h.future.slice(0, -1), last: 0 } });
    setCrops((c) => ({ ...c, [active.id]: next }));
  };

  const changeRatio = (p: Partial<Settings>) => {
    const next = { ...s, ...p };
    const r = resolveRatio(next.ratioId, next.custom, next.flip);
    patch(p);
    setShared(null);
    // Other images fall back to their own default box; the one on screen keeps its centre.
    setCrops(active && rect ? { [active.id]: r ? applyRatio(rect, r, bounds) : rect } : {});
  };

  const typed = (side: "x" | "y" | "w" | "h", v: number | "") => {
    if (!rect || v === "") return;
    const r = side === "w" || side === "h" ? withSide(rect, side, v, bounds, ratio) : clampRect({ ...rect, [side]: v }, bounds);
    const limited = (side === "w" || side === "h") && ratio ? false : r[side] !== Math.round(v);
    setNotice(limited ? `${side.toUpperCase()} was limited to ${r[side]} so the box stays inside the image.` : null);
    setRect(r);
  };

  const smart = async () => {
    if (!img.loaded || !rect) return;
    const [{ sampleImage }, { smartCropRect }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/smartcrop"),
    ]);
    const d = sampleImage(img.loaded.bitmap, 200);
    setRect(clampRect(smartCropRect(d.data, d.width, d.height, iw, ih, ratio ?? rect.w / rect.h), bounds));
    setNotice("Moved the box to the most detailed area. Adjust it if needed.");
  };

  const trimBorders = async () => {
    if (!img.loaded || !active) return;
    const [{ sampleImage }, { trimBounds }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/smartcrop"),
    ]);
    const d = sampleImage(img.loaded.bitmap, 2000);
    const t = trimBounds(d.data, d.width, d.height, trim);
    if (!t) {
      setNotice("Nothing is left after trimming at this tolerance. Lower it and try again.");
      return;
    }
    const k = iw / d.width;
    patch({ ratioId: "free" });
    setShared(null);
    setCrops({ [active.id]: clampRect({ x: t.x * k, y: t.y * k, w: t.w * k, h: t.h * k }, bounds) });
    setNotice(`Trimmed the border to ${Math.round(t.w * k)} × ${Math.round(t.h * k)} px.`);
  };

  const applyToAll = () => {
    if (!rect) return;
    setShared(toFraction(rect, bounds));
    setCrops({});
    setNotice("This crop (same relative position and size) will be used for every image you have not adjusted by hand.");
  };

  const process = async (file: File, signal: AbortSignal, id: number) => {
    const [{ encodeCanvas, loadBitmap, sampleImage }, { renderCrop }, { flatten, guardMemory }, { smartCropRect }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/cropRender"),
      import("../../lib/resizecrop/render"),
      import("../../lib/resizecrop/smartcrop"),
    ]);
    const { bitmap, width, height } = await loadBitmap(file);
    try {
      const b = { w: width, h: height };
      let r = crops[id];
      if (!r && shared) r = fromFraction(shared, b);
      if (!r && s.auto === "smart") {
        const d = sampleImage(bitmap, 200);
        r = smartCropRect(d.data, d.width, d.height, width, height, ratio ?? 1);
      }
      r = clampRect(r ?? defaultCrop(b, ratio), b);
      const size = outputSize(r, s.outW, s.outH);
      guardMemory(size.w, size.h);
      const type = cropOutputType(s.format, sameFormat(file), s.shape);
      let canvas = await renderCrop(bitmap, r, { outW: size.w, outH: size.h, shape: s.shape, radius: s.radius, signal });
      if (type === "image/jpeg") canvas = flatten(canvas, s.bgColor);
      const blob = await encodeCanvas(canvas, type, s.quality);
      return { blob, name: croppedName(file.name, EXT[type]), note: `${size.w} × ${size.h}` };
    } finally {
      bitmap.close();
    }
  };
  const runAll = () => void run((file, signal) => process(file, signal, jobs.find((j) => j.file === file)?.id ?? -1));

  const only = results.length === 1 && results[0].blob ? results[0] : null;
  const onlyUrl = useObjectUrl(only?.blob);
  const type = cropOutputType(s.format, active ? sameFormat(active.file) : "image/png", s.shape);
  const jpegWarn = s.shape !== "rect" && type === "image/jpeg";
  const hh = active ? hist[active.id] : undefined;
  const maxRadius = Math.max(1, Math.floor(Math.min(rect?.w ?? 1000, rect?.h ?? 1000) / 2));

  return (
    <div className="rc-layout has-side">
      <div>
        <FileDrop accept={ACCEPT} onFiles={add} pasteFromClipboard label="Drop images to crop" hint="JPG, PNG, WebP, GIF, AVIF · one or many · files stay on your device" />
        {img.error && <Note tone="warn">{img.error}</Note>}
        {jobs.length > 1 && (
          <div className="rc-thumbs" role="group" aria-label="Images in this batch" style={{ marginTop: 16 }}>
            {jobs.map((j, i) => (
              <Thumb key={j.id} file={j.file} active={j.id === active?.id} label={`Edit image ${i + 1}: ${j.file.name}`} onClick={() => setActiveId(j.id)} />
            ))}
          </div>
        )}
        {active && img.loaded && img.url && rect && (
          <div style={{ marginTop: 16 }}>
            <Suspense fallback={<p className="tk-muted">Loading crop preview...</p>}>
              <LazyCropStage url={img.url} imgW={iw} imgH={ih} rect={rect} onChange={setRect} ratio={ratio} shape={s.shape} radius={s.radius} grid={s.grid} />
            </Suspense>
            <p className="tk-muted" style={{ marginTop: 8 }}>
              {active.file.name}: {iw} × {ih} px. Crop {rect.w} × {rect.h} px at {rect.x}, {rect.y}.
            </p>
            <div className="rc-actions">
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={undo} disabled={!hh?.past.length}>
                Undo
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={redo} disabled={!hh?.future.length}>
                Redo
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setRect(defaultCrop(bounds, ratio))}>
                Reset box
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={smart}>
                Smart crop
              </button>
              {jobs.length > 1 && (
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={applyToAll}>
                  Use this crop for all
                </button>
              )}
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => remove(active.id)}>
                Remove image
              </button>
            </div>
          </div>
        )}
        {active && !img.loaded && !img.error && (
          <p className="tk-muted" style={{ marginTop: 16 }}>
            Opening image…
          </p>
        )}
        {notice && (
          <div style={{ marginTop: 12 }}>
            <Note>{notice}</Note>
          </div>
        )}
        {jobs.length > 0 && (
          <div className="rc-actions" style={{ marginTop: 16 }}>
            <button type="button" className="tk-btn" disabled={busy || !rect} onClick={runAll}>
              {busy ? "Cropping…" : jobs.length > 1 ? `Crop ${jobs.length} images` : "Crop image"}
            </button>
            <button
              type="button"
              className="tk-btn tk-btn-ghost"
              onClick={() => {
                clear();
                setCrops({});
                setShared(null);
                setNotice(null);
              }}
            >
              Remove all
            </button>
          </div>
        )}
        {only?.blob && onlyUrl && (
          <div style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0 }}>Result</h3>
            <div className="rc-preview rc-checker">
              <img src={onlyUrl} alt="Cropped result" />
            </div>
            <div style={{ marginTop: 12 }}>
              <ResultActions blob={only.blob} name={only.name} />
            </div>
          </div>
        )}
        <FileResults items={results} zipName="cropped-images.zip" busy={busy} progress={progress} onCancel={cancel} />
      </div>

      <div className="rc-side">
        <section className="rc-group" aria-label="Shape and ratio">
          <h3>Ratio</h3>
          <div className="rc-seg" role="group" aria-label="Aspect ratio">
            {RATIO_PRESETS.map((p) => (
              <button key={p.id} type="button" aria-pressed={s.ratioId === p.id} onClick={() => changeRatio({ ratioId: p.id })}>
                {p.label}
              </button>
            ))}
          </div>
          {s.ratioId === "custom" && (
            <label className="tk-field">
              <span className="tk-field-label">Custom ratio (width:height)</span>
              <span className="tk-field-control">
                <input type="text" inputMode="decimal" value={s.custom} onChange={(e) => changeRatio({ custom: e.target.value })} placeholder="5:4" aria-invalid={ratio === null} />
              </span>
              {ratio === null && <span className="tk-field-hint">Type two numbers such as 5:4 or 2.35:1.</span>}
            </label>
          )}
          {s.ratioId !== "free" && <Toggle label="Swap portrait / landscape" checked={s.flip} onChange={(flip) => changeRatio({ flip })} />}
          <Seg
            label="Shape"
            value={s.shape}
            onChange={(shape) => {
              if (shape === "circle" && s.ratioId === "free") changeRatio({ shape, ratioId: "1:1" });
              else patch({ shape });
            }}
            options={[
              { value: "rect", label: "Rectangle" },
              { value: "circle", label: "Circle / ellipse" },
              { value: "rounded", label: "Rounded" },
            ]}
          />
          {s.shape === "rounded" && <Slider label="Corner radius" value={clampRadius(s.radius, rect?.w ?? 1000, rect?.h ?? 1000)} min={0} max={maxRadius} unit=" px" onChange={(radius) => patch({ radius })} />}
          <Toggle label="Rule-of-thirds grid" checked={s.grid} onChange={(grid) => setSaved({ ...s, grid })} />
        </section>

        <section className="rc-group" aria-label="Crop box in pixels">
          <h3>Exact box (pixels)</h3>
          <div className="rc-fields-2">
            <CommitNumber label="X" value={rect?.x ?? 0} onCommit={(v) => typed("x", v)} min={0} max={iw || undefined} />
            <CommitNumber label="Y" value={rect?.y ?? 0} onCommit={(v) => typed("y", v)} min={0} max={ih || undefined} />
            <CommitNumber label="Width" value={rect?.w ?? 0} onCommit={(v) => typed("w", v)} min={1} max={iw || undefined} />
            <CommitNumber label="Height" value={rect?.h ?? 0} onCommit={(v) => typed("h", v)} min={1} max={ih || undefined} />
          </div>
          <p className="tk-muted" style={{ margin: 0 }}>
            Keyboard: focus the box, then arrows move 1 px, Shift+arrows 10 px, Alt+arrows resize. Ctrl+scroll or pinch zooms.
          </p>
        </section>

        <section className="rc-group" aria-label="Trim borders">
          <h3>Trim borders</h3>
          <Slider label="Tolerance" value={trim} min={0} max={60} unit="%" onChange={setTrim} hint="Removes transparent or same-colour edges" />
          <button type="button" className="tk-btn tk-btn-ghost" disabled={!img.loaded} onClick={trimBorders}>
            Trim to content
          </button>
        </section>

        <section className="rc-group" aria-label="Output">
          <h3>Output</h3>
          <FormatControls format={s.format} quality={s.quality} onFormat={(format) => patch({ format })} onQuality={(quality) => patch({ quality })} />
          <div className="rc-fields-2">
            <CommitNumber label="Resize to width" value={s.outW} allowBlank placeholder="original" onCommit={(outW) => patch({ outW })} min={1} unit="px" />
            <CommitNumber label="Resize to height" value={s.outH} allowBlank placeholder="original" onCommit={(outH) => patch({ outH })} min={1} unit="px" />
          </div>
          <p className="tk-muted" style={{ margin: 0 }}>
            Leave both empty to keep the original resolution. One side alone keeps the crop shape. Both sides give an exact size, such as a 400 × 400 avatar.
          </p>
          {jpegWarn && (
            <>
              <Note tone="warn">JPG cannot store transparency, so the corners outside the shape are filled with this colour. Choose PNG or WebP to keep them transparent.</Note>
              <ColorField label="Fill colour" value={s.bgColor} onChange={(bgColor) => patch({ bgColor })} />
            </>
          )}
          {jobs.length > 1 && (
            <Seg
              label="Images you have not adjusted"
              value={s.auto}
              onChange={(auto) => patch({ auto })}
              options={[
                { value: "center", label: "Centre" },
                { value: "smart", label: "Smart crop" },
              ]}
            />
          )}
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setSaved(DEFAULTS)}>
            Reset settings
          </button>
        </section>
      </div>
    </div>
  );
}

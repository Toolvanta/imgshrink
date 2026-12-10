"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { FileDrop, FileResults, Slider, Toggle, useFileJobs, useLocalState } from "#shared/ui";
import { formatBytes } from "#shared/core";
import type { OutputType } from "../../lib/resizecrop/browser";
import { levelAngle, straightenAngle } from "../../lib/resizecrop/rotate";
import { transformSize, type StraightenFill } from "../../lib/resizecrop/rotateRender";
import { NO_OPS, describeOps, isIdentity, mod4, splitAngle, type Ops } from "../../lib/resizecrop/rotateOps";
import { checkOutputSize } from "../../lib/resizecrop/geometry";
import { croppedName } from "../../lib/resizecrop/crop";
import { ColorField, CommitNumber, FormatControls, Note, ResultActions, Seg, Thumb, type FormatChoice } from "../_components/resizecrop/controls";
import { useLoadedImage, useObjectUrl } from "../_components/resizecrop/hooks";

const ACCEPT = "image/*";
const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const sameFormat = (f: Blob): OutputType => (f.type === "image/png" || f.type === "image/webp" ? f.type : "image/jpeg");

type Settings = {
  fill: StraightenFill;
  keepRatio: boolean;
  transparent: boolean;
  bgColor: string;
  lossless: boolean;
  grid: boolean;
  format: FormatChoice;
  quality: number;
};

const DEFAULTS: Settings = { fill: "crop", keepRatio: false, transparent: true, bgColor: "#ffffff", lossless: false, grid: true, format: "same", quality: 0.92 };

const PREVIEW_SIDE = 900;

export function Tool() {
  const [saved, setSaved] = useLocalState<Settings>("rc.rotate.v1", DEFAULTS);
  const s = useMemo<Settings>(() => ({ ...DEFAULTS, ...saved }), [saved]);
  const { jobs, results, progress, add, remove, clear, reset, run, cancel, busy } = useFileJobs();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [ops, setOps] = useState<Ops>(NO_OPS);
  const [angle, setAngle] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [line, setLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);

  const active = jobs.find((j) => j.id === activeId) ?? jobs[0] ?? null;
  const img = useLoadedImage(active?.file ?? null);
  const iw = img.loaded?.width ?? 0;
  const ih = img.loaded?.height ?? 0;
  const isJpeg = active?.file.type === "image/jpeg";
  const size = iw ? transformSize(iw, ih, { ops, angle, fill: s.fill, keepRatio: s.keepRatio }) : null;
  const bg = s.fill === "expand" && !s.transparent ? s.bgColor : null;

  const patch = (p: Partial<Settings>) => {
    setSaved({ ...s, ...p });
    reset();
  };
  const edit = (o: Partial<Ops>, a?: number) => {
    setOps((cur) => ({ ...cur, ...o }));
    if (a !== undefined) setAngle(a);
    setNotice(null);
    reset();
  };

  // A small copy of the picture keeps the live preview fast on big photos.
  useEffect(() => {
    small.current = null;
    const bmp = img.loaded?.bitmap;
    if (!bmp) return;
    let cancelled = false;
    import("../../lib/resizecrop/browser").then(({ context2d, makeCanvas }) => {
      if (cancelled) return;
      const k = Math.min(1, PREVIEW_SIDE / Math.max(bmp.width, bmp.height));
      const c = makeCanvas(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)));
      const ctx = context2d(c);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      small.current = c;
    });
    return () => {
      cancelled = true;
    };
  }, [img.loaded]);

  useEffect(() => {
    const host = hostRef.current;
    const src = small.current;
    if (!host) return;
    if (!src) {
      host.replaceChildren();
      return;
    }
    let cancelled = false;
    import("../../lib/resizecrop/rotateRender").then(({ renderTransform }) => {
      if (cancelled) return;
      const c = renderTransform(src, { ops, angle, fill: s.fill, keepRatio: s.keepRatio, bg });
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", "Live preview of the rotated image");
      host.replaceChildren(c);
    });
    return () => {
      cancelled = true;
    };
  }, [img.loaded, ops, angle, s.fill, s.keepRatio, bg]);

  const setAngleTyped = (v: number | "") => {
    if (v === "") return;
    const sp = splitAngle(v);
    if (sp.quarter) setOps((cur) => ({ ...cur, quarter: mod4(cur.quarter + sp.quarter) }));
    setAngle(sp.angle);
    if (sp.quarter || sp.angle !== v) setNotice(`Angles are wrapped: ${v}° became ${sp.quarter ? `${sp.quarter * 90}° turn and ` : ""}${sp.angle}°.`);
    else setNotice(null);
    reset();
  };

  const suggest = async () => {
    if (!img.loaded) return;
    const [{ sampleImage }, { estimateTilt }, { toGray }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/rotate"),
      import("../../lib/resizecrop/smartcrop"),
    ]);
    const d = sampleImage(img.loaded.bitmap, 480);
    const t = estimateTilt(toGray(d.data, d.width, d.height), d.width, d.height);
    if (t === null) setNotice("No clear horizon or vertical lines were found. Use Draw a level line instead.");
    else if (Math.abs(t) < 0.2) setNotice("The photo already looks level.");
    else {
      setAngle(straightenAngle(t));
      setNotice(`Suggested ${t > 0 ? "+" : ""}${t}°. The photo was rotated by that amount: adjust it with the slider if it looks wrong.`);
      reset();
    }
  };

  // Draw a line along something that should be level or upright; the angle is worked out from it.
  const lineDown = (e: RPointerEvent) => {
    if (!drawing) return;
    const r = e.currentTarget.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    setLine({ x1: x, y1: y, x2: x, y2: y });
  };
  const lineMove = (e: RPointerEvent) => {
    if (!drawing || !line) return;
    const r = e.currentTarget.getBoundingClientRect();
    setLine({ ...line, x2: e.clientX - r.left, y2: e.clientY - r.top });
  };
  const lineUp = () => {
    if (!drawing || !line) return;
    if (Math.hypot(line.x2 - line.x1, line.y2 - line.y1) > 12) {
      const delta = levelAngle(line.x1, line.y1, line.x2, line.y2);
      const next = straightenAngle(angle + delta);
      setAngle(next);
      setNotice(`Rotated by ${delta > 0 ? "+" : ""}${delta}° to level the line.`);
      reset();
    }
    setLine(null);
    setDrawing(false);
  };

  const process = async (file: File) => {
    const [{ encodeCanvas, fileBytes, loadBitmap }, { flatten, guardMemory }, { renderTransform }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/render"),
      import("../../lib/resizecrop/rotateRender"),
    ]);
    const dot = file.name.lastIndexOf(".");
    const base = dot > 0 ? file.name.slice(0, dot) : file.name;
    if (s.lossless && file.type === "image/jpeg" && angle === 0 && !isIdentity(ops)) {
      const [{ readJpegOrientation, setJpegOrientation }, { orientationAfter }] = await Promise.all([
        import("../../lib/resizecrop/exif"),
        import("../../lib/resizecrop/rotateOps"),
      ]);
      const bytes = await fileBytes(file);
      const next = orientationAfter(readJpegOrientation(bytes), ops);
      const out = setJpegOrientation(bytes, next);
      return { blob: new Blob([out as BlobPart], { type: "image/jpeg" }), name: croppedName(file.name, "jpg", "rotated"), note: "lossless: only the orientation tag changed" };
    }
    const { bitmap, width, height } = await loadBitmap(file);
    try {
      const o = { ops, angle, fill: s.fill, keepRatio: s.keepRatio };
      const out = transformSize(width, height, o);
      const bad = checkOutputSize(out.w, out.h);
      if (bad) throw new Error(bad);
      guardMemory(out.w, out.h);
      const type = s.format === "same" ? sameFormat(file) : s.format;
      let canvas = renderTransform(bitmap, { ...o, bg });
      if (type === "image/jpeg") canvas = flatten(canvas, s.bgColor);
      const blob = await encodeCanvas(canvas, type, s.quality);
      return { blob, name: `${base}-rotated.${EXT[type]}`, note: `${out.w} × ${out.h} · ${describeOps(ops, angle)}` };
    } finally {
      bitmap.close();
    }
  };

  const only = results.length === 1 && results[0].blob ? results[0] : null;
  const onlyUrl = useObjectUrl(only?.blob);
  const noChange = isIdentity(ops, angle);
  const losslessActive = s.lossless && isJpeg && angle === 0 && !noChange;

  return (
    <div className="rc-layout has-side">
      <div>
        <FileDrop accept={ACCEPT} onFiles={add} pasteFromClipboard label="Drop photos to rotate or straighten" hint="JPG, PNG, WebP, GIF, AVIF · many at once · files stay on your device" />
        {img.error && <Note tone="warn">{img.error}</Note>}
        {jobs.length > 1 && (
          <div className="rc-thumbs" role="group" aria-label="Images in this batch" style={{ marginTop: 16 }}>
            {jobs.map((j, i) => (
              <Thumb key={j.id} file={j.file} active={j.id === active?.id} label={`Preview image ${i + 1}: ${j.file.name}`} onClick={() => setActiveId(j.id)} />
            ))}
          </div>
        )}
        {active && img.loaded && (
          <div className="rc-compare" style={{ marginTop: 16 }}>
            <figure>
              <div className="rc-preview rc-checker">{img.url && <img src={img.url} alt="Original" />}</div>
              <figcaption>
                Before: {iw} × {ih} px · {formatBytes(active.file.size)}
              </figcaption>
            </figure>
            <figure>
              <div className="rc-preview rc-checker">
                <div className="rc-previewbox" onPointerDown={lineDown} onPointerMove={lineMove} onPointerUp={lineUp} onPointerCancel={lineUp} data-drawing={drawing || undefined}>
                  <div ref={hostRef} />
                  {s.grid && <span className="rc-gridlines" aria-hidden="true" />}
                  {line && (
                    <svg className="rc-horizon" aria-hidden="true">
                      <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
                    </svg>
                  )}
                </div>
              </div>
              <figcaption aria-live="polite">
                After: {size ? `${size.w} × ${size.h} px` : ""} · {describeOps(ops, angle)}
              </figcaption>
            </figure>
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
            <button type="button" className="tk-btn" disabled={busy} onClick={() => void run((file) => process(file))}>
              {busy ? "Working…" : noChange ? `Fix orientation of ${jobs.length} image${jobs.length > 1 ? "s" : ""}` : `Apply to ${jobs.length} image${jobs.length > 1 ? "s" : ""}`}
            </button>
            {active && jobs.length > 1 && (
              <button type="button" className="tk-btn tk-btn-ghost" onClick={() => remove(active.id)}>
                Remove this image
              </button>
            )}
            <button
              type="button"
              className="tk-btn tk-btn-ghost"
              onClick={() => {
                clear();
                edit(NO_OPS, 0);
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
              <img src={onlyUrl} alt="Rotated result" />
            </div>
            <div style={{ marginTop: 12 }}>
              <ResultActions blob={only.blob} name={only.name} />
            </div>
          </div>
        )}
        <FileResults items={results} zipName="rotated-images.zip" busy={busy} progress={progress} onCancel={cancel} />
      </div>

      <div className="rc-side">
        <section className="rc-group" aria-label="Rotate and flip">
          <h3>Rotate &amp; flip</h3>
          <div className="rc-seg" role="group" aria-label="Quarter turns and mirror">
            <button type="button" onClick={() => edit({ quarter: mod4(ops.quarter - 1) })}>
              ↺ 90° left
            </button>
            <button type="button" onClick={() => edit({ quarter: mod4(ops.quarter + 1) })}>
              ↻ 90° right
            </button>
            <button type="button" onClick={() => edit({ quarter: mod4(ops.quarter + 2) })}>
              180°
            </button>
            <button type="button" aria-pressed={ops.flipH} onClick={() => edit({ flipH: !ops.flipH })}>
              ⇋ Flip horizontal
            </button>
            <button type="button" aria-pressed={ops.flipV} onClick={() => edit({ flipV: !ops.flipV })}>
              ⇅ Flip vertical
            </button>
          </div>
          <p className="tk-muted" style={{ margin: 0 }}>
            The same edits are applied to every image in the batch.
          </p>
        </section>

        <section className="rc-group" aria-label="Straighten">
          <h3>Straighten</h3>
          <Slider label="Angle" value={angle} min={-45} max={45} step={0.1} unit="°" onChange={(a) => edit({}, a)} />
          <CommitNumber label="Type an angle" value={angle} unit="°" onCommit={setAngleTyped} hint="370 becomes 10; 100 becomes a quarter turn plus 10" />
          <div className="rc-actions">
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!img.loaded} onClick={suggest}>
              Suggest angle
            </button>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!img.loaded} aria-pressed={drawing} onClick={() => setDrawing((d) => !d)}>
              {drawing ? "Cancel line" : "Draw a level line"}
            </button>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => edit(NO_OPS, 0)}>
              Reset
            </button>
          </div>
          {drawing && <Note>Drag along a line that should be level (a horizon) or upright (a building edge) on the After picture.</Note>}
          <Toggle label="Show grid" checked={s.grid} onChange={(grid) => setSaved({ ...s, grid })} />
          <Seg
            label="Corners after straightening"
            value={s.fill}
            onChange={(fill) => patch({ fill })}
            options={[
              { value: "crop", label: "Auto-crop" },
              { value: "expand", label: "Expand canvas" },
            ]}
          />
          {s.fill === "crop" && <Toggle label="Keep the original shape" checked={s.keepRatio} onChange={(keepRatio) => patch({ keepRatio })} hint="Off keeps the largest possible area" />}
          {s.fill === "expand" && (
            <>
              <Toggle label="Transparent corners" checked={s.transparent} onChange={(transparent) => patch({ transparent })} hint="PNG and WebP only; JPG always needs a fill colour" />
              <ColorField label={s.transparent ? "Fill colour (JPG)" : "Fill colour"} value={s.bgColor} onChange={(bgColor) => patch({ bgColor })} />
            </>
          )}
        </section>

        <section className="rc-group" aria-label="Output">
          <h3>Output</h3>
          <Toggle
            label="Lossless JPEG rotate"
            checked={s.lossless}
            onChange={(lossless) => patch({ lossless })}
            hint="JPEGs get only their orientation tag changed: instant, no quality loss. A few old apps ignore the tag."
          />
          {s.lossless && !isJpeg && active && <Note>Lossless rotation only applies to JPEG files; this one is rotated by pixels.</Note>}
          {s.lossless && angle !== 0 && <Note>A free angle always rotates the pixels, so the lossless option is skipped.</Note>}
          {!losslessActive && <FormatControls format={s.format} quality={s.quality} onFormat={(format) => patch({ format })} onQuality={(quality) => patch({ quality })} />}
          <p className="tk-muted" style={{ margin: 0 }}>
            Pixel rotation applies the camera&apos;s EXIF orientation to the picture and resets the tag, so the result looks the same in every app. To fix sideways photos without any other change, apply with no edits.
          </p>
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setSaved(DEFAULTS)}>
            Reset settings
          </button>
        </section>
      </div>
    </div>
  );
}

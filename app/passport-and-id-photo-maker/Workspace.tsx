"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { FileDrop, Select, Slider, Toggle, useLocalState } from "#shared/ui";
import { downloadBlob, formatBytes } from "#shared/core";
import { clamp, roundTo } from "../../lib/resizecrop/geometry";
import { CUSTOM_SPEC_ID, ID_SPECS, complianceChecks, crownTopFraction, customSpec, specPixels, type CheckItem, type IdPhotoSpec } from "../../lib/resizecrop/idPhotoSpecs";
import { faceDetectorAvailable, renderIdFrame, type FrameOptions } from "../../lib/resizecrop/idPhotoRender";
import { fitHead, frameToSource, headHeightMm, initialView, minCoverScale, panView, sourceToFrame, type Pt, type View } from "../../lib/resizecrop/idPhotoView";
import { PAPERS, packUniform, paperSize, type PackResult } from "../../lib/resizecrop/print";
import { renderSheet, type CutGuides } from "../../lib/resizecrop/sheet";
import { ColorField, CommitNumber, Note, Seg } from "../_components/resizecrop/controls";
import { useLoadedImage } from "../_components/resizecrop/hooks";

const ACCEPT = "image/*";

type Settings = {
  specId: string;
  customW: number | "";
  customH: number | "";
  dpi: 300 | 600;
  replaceBg: boolean;
  /** Empty = the colour the document asks for. */
  bgColor: string;
  tolerance: number;
  feather: number;
  brightness: number;
  contrast: number;
  format: "image/jpeg" | "image/png";
  paperId: string;
  orient: "auto" | "portrait" | "landscape";
  copies: number | "";
  gap: number | "";
  margin: number | "";
  guides: CutGuides;
};

const DEFAULTS: Settings = {
  specId: "us",
  customW: 35,
  customH: 45,
  dpi: 300,
  replaceBg: false,
  bgColor: "",
  tolerance: 14,
  feather: 2,
  brightness: 0,
  contrast: 0,
  format: "image/jpeg",
  paperId: "4x6",
  orient: "auto",
  copies: "",
  gap: 2,
  margin: 4,
  guides: "lines",
};

const BG_SWATCHES = ["#ffffff", "#efefef", "#cfe3f5"];
const MAX_PREVIEW = 480;


export function Tool() {
  const [saved, setSaved] = useLocalState<Settings>("rc.id.v1", DEFAULTS);
  const s = useMemo<Settings>(() => ({ ...DEFAULTS, ...saved }), [saved]);
  const [file, setFile] = useState<File | null>(null);
  const img = useLoadedImage(file);
  const iw = img.loaded?.width ?? 0;
  const ih = img.loaded?.height ?? 0;
  const fileKey = file ? `${file.name}:${file.size}:${file.lastModified}` : "";
  const hostRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [markMode, setMarkMode] = useState<"idle" | "crown" | "chin">("idle");
  const [busy, setBusy] = useState<string | null>(null);
  const [out, setOut] = useState<{ blob: Blob; name: string; note: string } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const spec: IdPhotoSpec = useMemo(() => {
    if (s.specId === CUSTOM_SPEC_ID) return customSpec(Math.max(10, Number(s.customW) || 35), Math.max(10, Number(s.customH) || 45));
    return ID_SPECS.find((x) => x.id === s.specId) ?? ID_SPECS[0];
  }, [s.specId, s.customW, s.customH]);
  const px = spec.digitalPx && s.dpi === 300 ? spec.digitalPx : specPixels(spec, s.dpi);
  const outW = px.w;
  const outH = px.h;
  const metaDpi = Math.round(outW / (spec.widthMm / 25.4));
  const bgColor = s.bgColor || spec.backgroundHex;
  const frameKey = `${fileKey}|${outW}x${outH}`;

  const patch = (p: Partial<Settings>) => {
    setSaved({ ...s, ...p });
    setOut(null);
  };

  // View and marks belong to one photo and one frame size; a new photo or size starts fresh.
  const [viewState, setViewState] = useState<{ key: string; view: View } | null>(null);
  const baseView = useMemo(() => (iw ? initialView(iw, ih, outW, outH) : null), [iw, ih, outW, outH]);
  const view: View | null = viewState?.key === frameKey ? viewState.view : baseView;
  const cover = iw ? minCoverScale(iw, ih, outW, outH, 0) : 1;
  const setView = (v: View) => {
    setViewState({ key: frameKey, view: { ...v, s: clamp(v.s, cover * 0.25, cover * 14), rot: clamp(v.rot, -20, 20) } });
    setOut(null);
  };
  const [markState, setMarkState] = useState<{ key: string; crown?: Pt; chin?: Pt; roll?: number } | null>(null);
  const marks = markState?.key === fileKey ? markState : { key: fileKey };
  const setMarks = (m: { crown?: Pt; chin?: Pt; roll?: number }) => setMarkState({ key: fileKey, ...m });

  // A small copy of the photo keeps dragging smooth.
  const small = useMemo(() => {
    const bmp = img.loaded?.bitmap;
    if (!bmp) return null;
    const kk = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * kk));
    c.height = Math.max(1, Math.round(bmp.height * kk));
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return { c, kk };
  }, [img.loaded]);

  const opts: FrameOptions = { bgColor, replaceBg: s.replaceBg, tolerance: s.tolerance, feather: s.feather, brightness: s.brightness, contrast: s.contrast };
  const previewScale = Math.min(1, MAX_PREVIEW / Math.max(outW, outH));
  const frame = useMemo(
    () => (small && view ? renderIdFrame(small.c, small.kk, view, outW, outH, previewScale, opts) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [small, view, outW, outH, previewScale, bgColor, s.replaceBg, s.tolerance, s.feather, s.brightness, s.contrast],
  );
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (frame) {
      frame.canvas.setAttribute("role", "img");
      frame.canvas.setAttribute("aria-label", "Passport photo preview");
      host.replaceChildren(frame.canvas);
    } else host.replaceChildren();
  }, [frame]);

  // ----------------------------------------------------------- interaction
  const toFrame = (e: { clientX: number; clientY: number }, el: HTMLElement): Pt => {
    const r = el.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * outW, y: ((e.clientY - r.top) / r.height) * outH };
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !view) return;
    const r = e.currentTarget.getBoundingClientRect();
    const k = outW / r.width;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    if (markMode === "idle") setView(panView(view, dx * k, dy * k));
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && markMode !== "idle" && view) place(toFrame(e, e.currentTarget));
  };
  const place = (f: Pt) => {
    if (!view) return;
    const p = frameToSource(view, outW, outH, f);
    if (markMode === "crown") {
      setMarks({ crown: p });
      setMarkMode("chin");
    } else if (markMode === "chin" && marks.crown) {
      if (Math.abs(p.y - marks.crown.y) < 5) {
        setNotice("The chin must be below the top of the head. Click the chin again.");
        return;
      }
      const fitted = fitHead(view, spec, sourceToFrame(view, outW, outH, marks.crown), f, outW, outH);
      setMarks({ crown: marks.crown, chin: p });
      if (fitted) setView(fitted);
      setMarkMode("idle");
      setNotice("Fitted: the head is now sized to the middle of the allowed range. Fine-tune with the sliders or by dragging.");
    }
  };
  const key = (e: KeyboardEvent) => {
    if (!view) return;
    const step = e.shiftKey ? 10 : 1;
    if (e.key === "ArrowLeft") setView(panView(view, -step, 0));
    else if (e.key === "ArrowRight") setView(panView(view, step, 0));
    else if (e.key === "ArrowUp") setView(panView(view, 0, -step));
    else if (e.key === "ArrowDown") setView(panView(view, 0, step));
    else if (e.key === "+" || e.key === "=") setView({ ...view, s: view.s * 1.03 });
    else if (e.key === "-") setView({ ...view, s: view.s / 1.03 });
    else if (e.key === "[") setView({ ...view, rot: view.rot - 0.5 });
    else if (e.key === "]") setView({ ...view, rot: view.rot + 0.5 });
    else return;
    e.preventDefault();
  };

  const autoDetect = async () => {
    if (!img.loaded || !view) return;
    try {
      const { detectHead } = await import("../../lib/resizecrop/idPhotoRender");
      const d = await detectHead(img.loaded.bitmap);
      if (d.count === 0) setNotice("No face was found. Use Mark head instead.");
      else if (d.count > 1) setNotice("More than one face was found, so use Mark head to choose.");
      else if (d.crown && d.chin) {
        const fitted = fitHead(view, spec, sourceToFrame(view, outW, outH, d.crown), sourceToFrame(view, outW, outH, d.chin), outW, outH);
        setMarks({ crown: d.crown, chin: d.chin, roll: d.rollDeg });
        if (fitted) setView(fitted);
        setNotice("Face found and the photo fitted. The top of the head is an estimate: check the guide lines and adjust.");
      }
    } catch {
      setNotice("Face detection failed in this browser. Use Mark head instead.");
    }
  };

  // ------------------------------------------------------------ checks
  const headMm = view && marks.crown && marks.chin ? headHeightMm(view, spec, outW, outH, marks.crown, marks.chin) : null;
  const checks: CheckItem[] = useMemo(() => {
    if (!view || !frame) return [];
    const items = complianceChecks(spec, {
      headMm: headMm ?? (spec.headMinMm + spec.headMaxMm) / 2,
      rollDeg: marks.roll,
      sourceLongSide: Math.round(outH / view.s),
      requiredPx: outH,
      backgroundSpread: s.replaceBg ? undefined : frame.spread,
      luminanceSpread: frame.sideLight,
      centerOffsetMm:
        marks.crown && marks.chin
          ? ((sourceToFrame(view, outW, outH, marks.crown).x + sourceToFrame(view, outW, outH, marks.chin).x) / 2 - outW / 2) * (spec.widthMm / outW)
          : undefined,
    });
    if (headMm === null) items[0] = { label: "Head size", status: "info", detail: "Mark the head (crown and chin) to measure it." };
    if (s.replaceBg) items.push({ label: "Background", status: "info", detail: "Replaced with a flat colour. Check the edges around hair and shoulders." });
    return items;
  }, [view, frame, spec, headMm, marks.roll, marks.crown, marks.chin, outH, outW, s.replaceBg]);

  // ------------------------------------------------------------ outputs
  const fullFrame = (): HTMLCanvasElement => {
    if (!img.loaded || !view) throw new Error("Add a photo first.");
    return renderIdFrame(img.loaded.bitmap, 1, view, outW, outH, 1, opts).canvas;
  };

  const makePhoto = async () => {
    setBusy("photo");
    try {
      const [{ encodeUnder }, { withDpi }] = await Promise.all([
        import("../../lib/resizecrop/browser"),
        import("../../lib/resizecrop/dpi"),
      ]);
      const canvas = fullFrame();
      const maxBytes = spec.maxKb && s.format === "image/jpeg" ? spec.maxKb * 1024 : undefined;
      const enc = await encodeUnder(canvas, s.format, 0.92, maxBytes);
      const blob = await withDpi(enc.blob, metaDpi);
      const ext = s.format === "image/png" ? "png" : "jpg";
      const note = `${outW} × ${outH} px · ${roundTo(spec.widthMm, 1)} × ${roundTo(spec.heightMm, 1)} mm at ${metaDpi} DPI · ${formatBytes(blob.size)}${maxBytes ? (enc.fits ? ` (under ${spec.maxKb} KB)` : ` (over the ${spec.maxKb} KB limit: use a smaller size)`) : ""}`;
      setOut({ blob, name: `passport-photo-${spec.id}-${outW}x${outH}.${ext}`, note });
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not make the photo.");
    } finally {
      setBusy(null);
    }
  };

  const paper = PAPERS.find((p) => p.id === s.paperId) ?? PAPERS[4];
  const margin = Math.max(0, Number(s.margin) || 0);
  const gap = Math.max(0, Number(s.gap) || 0);
  const photoMm = { w: spec.widthMm, h: spec.heightMm };
  const layout = useMemo(() => {
    const tryOrient = (landscape: boolean): { page: { w: number; h: number }; pack: PackResult; cap: number } => {
      const page = paperSize(paper, landscape);
      const cap = packUniform(300, photoMm, page, margin, gap).pages[0]?.length ?? 0;
      const count = s.copies === "" ? cap : Math.min(300, Math.max(1, Math.round(Number(s.copies))));
      return { page, pack: packUniform(count, photoMm, page, margin, gap), cap };
    };
    const a = tryOrient(false);
    const b = tryOrient(true);
    if (s.orient === "portrait") return a;
    if (s.orient === "landscape") return b;
    return b.cap > a.cap ? b : a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, margin, gap, s.copies, s.orient, spec.widthMm, spec.heightMm]);
  const total = layout.pack.pages.reduce((n, p) => n + p.length, 0);

  const sheetOptions = (dpi: number) => ({ dpi, guides: s.guides, gapMm: gap, captionPt: 0 });
  const sheetFor = (source: HTMLCanvasElement, dpi: number) =>
    layout.pack.pages.map((pl) => renderSheet(layout.page, pl.map((placement) => ({ placement, source })), sheetOptions(dpi)));
  const sheetPreview = useMemo(
    () => (frame && layout.pack.pages[0] ? renderSheet(layout.page, layout.pack.pages[0].map((placement) => ({ placement, source: frame.canvas })), { dpi: 80, guides: s.guides, gapMm: gap, captionPt: 0 }) : null),
    [frame, layout, s.guides, gap],
  );
  const sheetHost = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = sheetHost.current;
    if (!host) return;
    if (sheetPreview) {
      sheetPreview.setAttribute("role", "img");
      sheetPreview.setAttribute("aria-label", `Print sheet preview with ${layout.pack.pages[0]?.length ?? 0} photos`);
      host.replaceChildren(sheetPreview);
    } else host.replaceChildren();
  }, [sheetPreview, layout]);

  const fileBase = `passport-sheet-${spec.id}-${paper.id}`;
  const downloadSheetJpg = async () => {
    setBusy("jpg");
    try {
      const { sheetsToJpegs } = await import("../../lib/resizecrop/sheet");
      const blobs = await sheetsToJpegs(sheetFor(fullFrame(), 300), 300);
      blobs.forEach((b, i) => downloadBlob(b, `${fileBase}${blobs.length > 1 ? `-${i + 1}` : ""}.jpg`));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not make the sheet.");
    } finally {
      setBusy(null);
    }
  };
  const downloadSheetPdf = async () => {
    setBusy("pdf");
    try {
      const { sheetsToPdf } = await import("../../lib/resizecrop/sheet");
      downloadBlob(await sheetsToPdf(sheetFor(fullFrame(), 300), layout.page, "Passport photo sheet"), `${fileBase}.pdf`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not make the PDF.");
    } finally {
      setBusy(null);
    }
  };

  // ------------------------------------------------------------ guides
  const topF = crownTopFraction(spec);
  const guides = {
    crown: topF * 100,
    chinMin: ((topF * spec.heightMm + spec.headMinMm) / spec.heightMm) * 100,
    chinMax: ((topF * spec.heightMm + spec.headMaxMm) / spec.heightMm) * 100,
    eyes: ((topF * spec.heightMm + 0.45 * ((spec.headMinMm + spec.headMaxMm) / 2)) / spec.heightMm) * 100,
  };
  const markPct = (p?: Pt) => {
    if (!p || !view) return null;
    const f = sourceToFrame(view, outW, outH, p);
    return { left: `${(f.x / outW) * 100}%`, top: `${(f.y / outH) * 100}%` };
  };
  const crownPt = markPct(marks.crown);
  const chinPt = markPct(marks.chin);
  const lowRes = !!view && view.s > 1;

  return (
    <div className="rc-layout has-side">
      <div>
        <FileDrop accept={ACCEPT} multiple={false} onFiles={(f) => { setFile(f[0] ?? null); setOut(null); setNotice(null); setMarkMode("idle"); }} pasteFromClipboard label="Drop a photo of your face" hint="Plain wall, even light, looking straight at the camera · stays on your device" />
        {img.error && <Note tone="warn">{img.error}</Note>}
        {!file && (
          <p className="tk-muted" style={{ marginTop: 12 }}>
            No photo handy? Pick a country on the right to see the size and head rules, then add a photo. Everything runs in your browser.
          </p>
        )}

        {view && img.loaded && (
          <section style={{ marginTop: 20 }} aria-label="Photo editor">
            <h3 style={{ marginTop: 0 }}>1. Frame the photo</h3>
            <div className="rc-actions" style={{ marginBottom: 10 }}>
              <button type="button" className="tk-btn tk-btn-sm" aria-pressed={markMode !== "idle"} onClick={() => { setMarkMode(markMode === "idle" ? "crown" : "idle"); setNotice(null); }}>
                {markMode === "idle" ? "Mark head: auto-fit" : "Cancel marking"}
              </button>
              {faceDetectorAvailable() && (
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => void autoDetect()}>
                  Detect face
                </button>
              )}
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => { setViewState(null); setMarkState(null); setOut(null); }}>
                Reset
              </button>
            </div>
            {markMode !== "idle" && (
              <Note>{markMode === "crown" ? "Step 1 of 2: click the very top of the head (the crown, including hair)." : "Step 2 of 2: click the bottom of the chin."}</Note>
            )}
            <div
              className="rc-idframe"
              style={{ aspectRatio: `${outW} / ${outH}`, maxWidth: 340 }}
              data-marking={markMode !== "idle" || undefined}
              tabIndex={0}
              role="group"
              aria-label="Photo frame. Drag to move, arrow keys to nudge, plus and minus to zoom, square brackets to rotate."
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={key}
            >
              <div ref={hostRef} className="rc-idcanvas" />
              <span className="rc-guide" style={{ top: `${guides.crown}%` }} aria-hidden="true">
                <span>Crown</span>
              </span>
              <span className="rc-guide" style={{ top: `${guides.eyes}%`, opacity: 0.6 }} aria-hidden="true">
                <span>Eyes (approx.)</span>
              </span>
              <span className="rc-band" style={{ top: `${guides.chinMin}%`, height: `${guides.chinMax - guides.chinMin}%` }} aria-hidden="true">
                <span>Chin</span>
              </span>
              <span className="rc-vline" aria-hidden="true" />
              {crownPt && <span className="rc-dot" style={crownPt} aria-hidden="true" />}
              {chinPt && <span className="rc-dot" style={chinPt} aria-hidden="true" />}
            </div>
            <p className="tk-muted" style={{ marginTop: 8 }}>
              Frame: {roundTo(spec.widthMm, 1)} × {roundTo(spec.heightMm, 1)} mm · {outW} × {outH} px. Place the crown on the top line and the chin inside the shaded band (head {spec.headMinMm.toFixed(0)}–{spec.headMaxMm.toFixed(0)} mm).
            </p>
            {lowRes && <Note tone="warn">This photo has fewer pixels than the frame needs, so it is enlarged and will look soft. Use a larger photo if you can.</Note>}
            <div className="rc-fields-2">
              <Slider label="Zoom" value={Math.round((view.s / cover) * 100)} min={25} max={1400} unit="%" onChange={(v) => setView({ ...view, s: (v / 100) * cover })} />
              <Slider label="Rotate" value={view.rot} min={-20} max={20} step={0.1} unit="°" onChange={(rot) => setView({ ...view, rot })} />
            </div>
            <div className="rc-seg" role="group" aria-label="Move the photo">
              <button type="button" onClick={() => setView(panView(view, -10, 0))} aria-label="Move photo left">←</button>
              <button type="button" onClick={() => setView(panView(view, 10, 0))} aria-label="Move photo right">→</button>
              <button type="button" onClick={() => setView(panView(view, 0, -10))} aria-label="Move photo up">↑</button>
              <button type="button" onClick={() => setView(panView(view, 0, 10))} aria-label="Move photo down">↓</button>
            </div>
          </section>
        )}
        {notice && (
          <div style={{ marginTop: 12 }}>
            <Note>{notice}</Note>
          </div>
        )}

        {view && checks.length > 0 && (
          <section style={{ marginTop: 20 }} aria-label="Checklist">
            <h3 style={{ marginTop: 0 }}>2. Checklist</h3>
            <ul className="rc-checklist">
              {checks.map((c) => (
                <li key={c.label}>
                  <span className={c.status === "pass" ? "rc-badge" : c.status === "warn" ? "rc-badge is-warn" : "rc-badge is-info"}>{c.status === "pass" ? "OK" : c.status === "warn" ? "Check" : "Info"}</span>
                  <span>
                    <strong>{c.label}:</strong> {c.detail}
                  </span>
                </li>
              ))}
            </ul>
            <p className="tk-muted">These automatic checks help you get ready but are not a guarantee of acceptance. The authority decides.</p>
          </section>
        )}

        {view && (
          <section style={{ marginTop: 20 }} aria-label="Downloads">
            <h3 style={{ marginTop: 0 }}>3. Download</h3>
            <div className="rc-actions">
              <button type="button" className="tk-btn" disabled={!!busy} onClick={() => void makePhoto()}>
                {busy === "photo" ? "Making…" : `Make digital photo (${outW} × ${outH})`}
              </button>
            </div>
            {out && (
              <div style={{ marginTop: 12 }}>
                <p className="tk-muted">{out.note}</p>
                <button type="button" className="tk-btn tk-btn-dark" onClick={() => downloadBlob(out.blob, out.name)}>
                  Download {out.name}
                </button>
              </div>
            )}
            <h4>Print sheet: {total} photos on {paper.label} {layout.page.w > layout.page.h ? "(landscape)" : "(portrait)"}{layout.pack.pages.length > 1 ? `, ${layout.pack.pages.length} pages` : ""}</h4>
            {layout.pack.rejected.length > 0 && <Note tone="warn">The photo does not fit on this paper. Choose bigger paper or smaller margins.</Note>}
            <div className="rc-sheet" ref={sheetHost} style={{ maxWidth: 360 }} />
            <p className="tk-muted">When printing, set the scale to Actual size (100%), not Fit to page, so the photos keep their exact size.</p>
            <div className="rc-actions">
              <button type="button" className="tk-btn" disabled={!!busy || !total} onClick={() => void downloadSheetJpg()}>
                {busy === "jpg" ? "Making…" : "Download sheet (JPG, 300 DPI)"}
              </button>
              <button type="button" className="tk-btn tk-btn-ghost" disabled={!!busy || !total} onClick={() => void downloadSheetPdf()}>
                {busy === "pdf" ? "Making…" : "Download sheet (PDF)"}
              </button>
            </div>
          </section>
        )}
      </div>

      <div className="rc-side">
        <section className="rc-group" aria-label="Document">
          <h3>Document</h3>
          <Select
            label="Country and document"
            value={s.specId}
            onChange={(specId) => patch({ specId })}
            options={[...ID_SPECS.map((x) => ({ value: x.id, label: x.label })), { value: CUSTOM_SPEC_ID, label: "Custom size (mm)" }]}
          />
          {s.specId === CUSTOM_SPEC_ID && (
            <div className="rc-fields-2">
              <CommitNumber label="Width" value={s.customW} onCommit={(customW) => patch({ customW })} min={10} unit="mm" />
              <CommitNumber label="Height" value={s.customH} onCommit={(customH) => patch({ customH })} min={10} unit="mm" />
            </div>
          )}
          <ul className="rc-checklist">
            <li>
              <span>
                <strong>Size:</strong> {roundTo(spec.widthMm, 1)} × {roundTo(spec.heightMm, 1)} mm
                {spec.digitalPx ? `, digital ${spec.digitalPx.w} × ${spec.digitalPx.h} px` : ""}
              </span>
            </li>
            <li>
              <span>
                <strong>Head:</strong> {spec.headMinMm.toFixed(0)}–{spec.headMaxMm.toFixed(0)} mm, crown to chin
              </span>
            </li>
            <li>
              <span>
                <strong>Background:</strong> {spec.background}
                {spec.maxKb ? ` · up to ${spec.maxKb} KB` : ""}
              </span>
            </li>
          </ul>
          <p className="tk-muted" style={{ margin: 0 }}>
            Rules change. Check the official requirements{spec.source ? <> at <a href={spec.source} rel="noopener noreferrer" target="_blank">the official source</a></> : ""} before you submit.
          </p>
          <Seg label="Resolution" value={String(s.dpi)} onChange={(v) => patch({ dpi: v === "600" ? 600 : 300 })} options={[{ value: "300", label: "300 DPI" }, { value: "600", label: "600 DPI" }]} />
        </section>

        <section className="rc-group" aria-label="Background and light">
          <h3>Background and light</h3>
          <Toggle label="Replace the background" checked={s.replaceBg} onChange={(replaceBg) => patch({ replaceBg })} hint="Works best on a plain wall. Turn off if the background is already right." />
          {s.replaceBg && (
            <>
              <ColorField label="Background colour" value={bgColor} swatches={BG_SWATCHES} onChange={(c) => patch({ bgColor: c })} />
              <Slider label="Tolerance" value={s.tolerance} min={2} max={45} onChange={(tolerance) => patch({ tolerance })} hint="Higher removes more of the wall" />
              <Slider label="Edge softness" value={s.feather} min={0} max={6} unit=" px" onChange={(feather) => patch({ feather })} />
            </>
          )}
          <Slider label="Brightness" value={s.brightness} min={-50} max={50} onChange={(brightness) => patch({ brightness })} />
          <Slider label="Contrast" value={s.contrast} min={-50} max={50} onChange={(contrast) => patch({ contrast })} />
        </section>

        <section className="rc-group" aria-label="Output and print sheet">
          <h3>Output and print sheet</h3>
          <Seg label="Digital photo format" value={s.format} onChange={(format) => patch({ format })} options={[{ value: "image/jpeg", label: "JPG" }, { value: "image/png", label: "PNG" }]} />
          <Select label="Paper" value={s.paperId} onChange={(paperId) => patch({ paperId })} options={PAPERS.map((p) => ({ value: p.id, label: p.label }))} />
          <Seg label="Paper direction" value={s.orient} onChange={(orient) => patch({ orient })} options={[{ value: "auto", label: "Best fit" }, { value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
          <div className="rc-fields-2">
            <CommitNumber label="Copies" value={s.copies} allowBlank placeholder={`fill (${layout.cap})`} min={1} onCommit={(copies) => patch({ copies })} hint="Empty fills the sheet" />
            <CommitNumber label="Gap" value={s.gap} min={0} unit="mm" onCommit={(gap) => patch({ gap })} />
            <CommitNumber label="Margin" value={s.margin} min={0} unit="mm" onCommit={(margin) => patch({ margin })} />
          </div>
          <Seg label="Cut guides" value={s.guides} onChange={(guides) => patch({ guides })} options={[{ value: "none", label: "None" }, { value: "lines", label: "Lines" }, { value: "corners", label: "Corner marks" }]} />
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setSaved(DEFAULTS)}>
            Reset settings
          </button>
        </section>
      </div>
    </div>
  );
}

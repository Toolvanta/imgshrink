"use client";

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { FileDrop, Select, Toggle, useLocalState } from "#shared/ui";
import { downloadBlob } from "#shared/core";
import { coverSourceRect, effectiveDpi, roundTo, type Size } from "../../lib/resizecrop/geometry";
import { PAPERS, PHOTO_SIZES, fitsPage, paperSize, shelfPack, wastePercent, type PackItem, type Placement } from "../../lib/resizecrop/print";
import type { CutGuides, SheetItem } from "../../lib/resizecrop/sheet";
import { CommitNumber, Note, Seg } from "../_components/resizecrop/controls";
import type { Focus } from "../_components/resizecrop/FocusFrame";
import { useBitmaps, useObjectUrl } from "../_components/resizecrop/hooks";

const LazyFocusFrame = lazy(() => import("../_components/resizecrop/FocusFrame").then((m) => ({ default: m.FocusFrame })));

const ACCEPT = "image/*";

type Settings = {
  paperId: string;
  landscape: boolean;
  margin: number | "";
  gap: number | "";
  sizeId: string;
  customW: number | "";
  customH: number | "";
  guides: CutGuides;
  captions: boolean;
  captionPt: number | "";
};

const DEFAULTS: Settings = {
  paperId: "a4",
  landscape: false,
  margin: 8,
  gap: 3,
  sizeId: "4x6",
  customW: 90,
  customH: 130,
  guides: "lines",
  captions: false,
  captionPt: 8,
};

const DPI = 300;
const CUSTOM = "custom";
const sizeOptions = [...PHOTO_SIZES.map((p) => ({ value: p.id, label: p.label })), { value: CUSTOM, label: "Custom (mm)" }];

type Entry = { id: number; photoId: number; sizeId: string; copies: number; focus: Focus };
type Photo = { id: number; file: File };
let nextId = 1;

function Thumb({ file, alt }: { file: File; alt: string }) {
  const url = useObjectUrl(file);
  return url ? <img src={url} alt={alt} style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8 }} /> : <span style={{ width: 56, height: 56 }} />;
}

function AdjustFrame({ file, imgW, imgH, aspect, focus, onChange }: { file: File; imgW: number; imgH: number; aspect: number; focus: Focus; onChange: (f: Focus) => void }) {
  const url = useObjectUrl(file);
  if (!url) return null;
  return (
    <Suspense fallback={<p className="tk-muted">Loading crop frame...</p>}>
      <LazyFocusFrame url={url} imgW={imgW} imgH={imgH} aspect={aspect} focus={focus} onChange={onChange} label={`Crop for ${file.name}`} maxWidth={220} />
    </Suspense>
  );
}

export function Workspace() {
  const [saved, setSaved] = useLocalState<Settings>("rc.print.v1", DEFAULTS);
  const s = useMemo<Settings>(() => ({ ...DEFAULTS, ...saved }), [saved]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { bitmaps, errors } = useBitmaps(photos);
  const previewHost = useRef<HTMLDivElement>(null);

  const patch = (p: Partial<Settings>) => setSaved({ ...s, ...p });
  const paper = PAPERS.find((p) => p.id === s.paperId) ?? PAPERS[0];
  const pageMm = paperSize(paper, s.landscape);
  const margin = Math.max(0, Number(s.margin) || 0);
  const gap = Math.max(0, Number(s.gap) || 0);
  const captionPt = Math.min(24, Math.max(4, Number(s.captionPt) || 8));
  const captionMm = s.captions ? (captionPt * 25.4) / 72 * 1.5 : 0;

  const sizeOf = (sizeId: string): Size => {
    if (sizeId === CUSTOM) return { w: Math.min(400, Math.max(10, Number(s.customW) || 90)), h: Math.min(400, Math.max(10, Number(s.customH) || 130)) };
    const p = PHOTO_SIZES.find((x) => x.id === sizeId) ?? PHOTO_SIZES[2];
    return { w: p.w, h: p.h };
  };

  const addFiles = (files: File[]) => {
    const fresh = files.map((file) => ({ id: nextId++, file }));
    setPhotos((p) => [...p, ...fresh]);
    setEntries((e) => [...e, ...fresh.map((f) => ({ id: nextId++, photoId: f.id, sizeId: s.sizeId, copies: 1, focus: { x: 0.5, y: 0.5, zoom: 1 } }))]);
    setPage(0);
  };
  const updateEntry = (id: number, p: Partial<Entry>) => setEntries((e) => e.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const addSize = (entry: Entry) => setEntries((e) => [...e, { ...entry, id: nextId++, copies: 1 }]);
  const removeEntry = (entry: Entry) => {
    const left = entries.filter((x) => x.id !== entry.id);
    setEntries(left);
    if (!left.some((x) => x.photoId === entry.photoId)) setPhotos((p) => p.filter((x) => x.id !== entry.photoId));
  };

  // How many fit on one empty page, for the "Fill page" button.
  const fillCount = (entry: Entry): number => {
    const sz = sizeOf(entry.sizeId);
    const probe: PackItem[] = Array.from({ length: 300 }, (_, i) => ({ id: String(i), w: sz.w, h: sz.h + captionMm }));
    return shelfPack(probe, pageMm, margin, gap, !s.captions).pages[0]?.length ?? 0;
  };

  // --------------------------------------------------------------- layout
  const layout = useMemo(() => {
    const items: (PackItem & { entry: Entry })[] = [];
    for (const e of entries) {
      const sz = sizeOf(e.sizeId);
      for (let n = 0; n < e.copies; n++) items.push({ id: `${e.id}:${n}`, w: sz.w, h: sz.h + captionMm, entry: e });
    }
    // Biggest first packs tighter.
    items.sort((a, b) => b.h * b.w - a.h * a.w);
    const res = shelfPack(items, pageMm, margin, gap, !s.captions);
    const byId = new Map(items.map((i) => [i.id, i.entry]));
    return { ...res, byId };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, pageMm.w, pageMm.h, margin, gap, captionMm, s.captions, s.customW, s.customH]);

  const tooBig = [...new Set(layout.rejected.map((id) => layout.byId.get(id)?.id))].filter((x): x is number => x !== undefined);
  const pageCount = layout.pages.length;
  const shownPage = Math.min(page, Math.max(0, pageCount - 1));
  const totalPhotos = layout.pages.reduce((n, p) => n + p.length, 0);
  const waste = wastePercent(layout.pages, pageMm, margin);

  const itemsFor = (placements: Placement[]): SheetItem[] => {
    const out: SheetItem[] = [];
    for (const pl of placements) {
      const entry = layout.byId.get(pl.id);
      const bmp = entry ? bitmaps[entry.photoId] : undefined;
      if (!entry || !bmp) continue;
      const photo = photos.find((p) => p.id === entry.photoId);
      out.push({
        placement: { ...pl, h: pl.h - captionMm },
        source: bmp.bitmap,
        focus: entry.focus,
        caption: s.captions && photo ? photo.file.name.replace(/\.[^.]+$/, "") : undefined,
      });
    }
    return out;
  };
  const opts = (dpi: number) => ({ dpi, guides: s.guides, gapMm: gap, captionPt: s.captions ? captionPt : 0 });

  useEffect(() => {
    const host = previewHost.current;
    if (!host) return;
    const pl = layout.pages[shownPage];
    if (!pl) {
      host.replaceChildren();
      return;
    }
    let cancelled = false;
    import("../../lib/resizecrop/sheet").then(({ renderSheet }) => {
      if (cancelled || !previewHost.current) return;
      const preview = renderSheet(pageMm, itemsFor(pl), opts(90));
      preview.setAttribute("role", "img");
      preview.setAttribute("aria-label", `Page ${shownPage + 1} of the print layout with ${pl.length} photos`);
      previewHost.current.replaceChildren(preview);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, shownPage, bitmaps, s.guides, s.captions, captionPt, gap]);

  // Resolution of each entry at its print size.
  const dpiOf = (e: Entry): number | null => {
    const b = bitmaps[e.photoId];
    if (!b) return null;
    const sz = sizeOf(e.sizeId);
    const r = coverSourceRect(b.width, b.height, sz.w, sz.h, e.focus, e.focus.zoom);
    return effectiveDpi(r.w, r.h, sz.w, sz.h);
  };

  const baseName = `photo-layout-${paper.id}`;
  const run = async (kind: string, fn: () => Promise<void>) => {
    setBusy(kind);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };
  const exportPdf = () =>
    run("pdf", async () => {
      const { renderSheet, sheetsToPdf } = await import("../../lib/resizecrop/sheet");
      const pages = layout.pages.map((pl) => renderSheet(pageMm, itemsFor(pl), opts(DPI)));
      downloadBlob(await sheetsToPdf(pages, pageMm, "Photo print layout"), `${baseName}.pdf`);
    });
  const exportJpg = () =>
    run("jpg", async () => {
      const { renderSheet, sheetsToJpegs } = await import("../../lib/resizecrop/sheet");
      const pages = layout.pages.map((pl) => renderSheet(pageMm, itemsFor(pl), opts(DPI)));
      const blobs = await sheetsToJpegs(pages, DPI);
      if (blobs.length === 1) downloadBlob(blobs[0], `${baseName}.jpg`);
      else {
        const { zipBlobs } = await import("#shared/core");
        downloadBlob(await zipBlobs(blobs.map((b, i) => ({ name: `${baseName}-${i + 1}.jpg`, blob: b }))), `${baseName}.zip`);
      }
    });
  const printNow = () =>
    run("print", async () => {
      const { renderSheet, sheetsToJpegs } = await import("../../lib/resizecrop/sheet");
      const pages = layout.pages.map((pl) => renderSheet(pageMm, itemsFor(pl), opts(150)));
      const blobs = await sheetsToJpegs(pages, 150, 0.92);
      const urls = blobs.map((b) => URL.createObjectURL(b));
      const frame = document.createElement("iframe");
      frame.setAttribute("aria-hidden", "true");
      frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      const cleanup = () => {
        urls.forEach((u) => URL.revokeObjectURL(u));
        frame.remove();
      };
      frame.srcdoc = `<!doctype html><html><head><style>@page{size:${pageMm.w}mm ${pageMm.h}mm;margin:0}html,body{margin:0;padding:0}img{display:block;width:${pageMm.w}mm;height:${pageMm.h}mm;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}</style></head><body>${urls.map((u) => `<img src="${u}" alt="">`).join("")}</body></html>`;
      frame.onload = () => {
        const win = frame.contentWindow;
        if (!win) return cleanup();
        win.onafterprint = cleanup;
        win.focus();
        win.print();
        setTimeout(cleanup, 120000);
      };
      document.body.appendChild(frame);
    });

  const rows = entries.map((e) => ({ e, photo: photos.find((p) => p.id === e.photoId) })).filter((r): r is { e: Entry; photo: Photo } => !!r.photo);

  return (
    <div className="rc-layout has-side">
      <div>
        <FileDrop accept={ACCEPT} onFiles={addFiles} pasteFromClipboard label="Drop the photos to print" hint="One photo for several copies, or many photos at once · stays on your device" />
        {Object.values(errors).map((m, i) => (
          <Note key={i} tone="warn">{m}</Note>
        ))}

        {rows.length > 0 && (
          <section style={{ marginTop: 20 }} aria-label="Photos on the sheet">
            <h3 style={{ marginTop: 0 }}>Photos and sizes</h3>
            <div className="rc-cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
              {rows.map(({ e, photo }) => {
                const sz = sizeOf(e.sizeId);
                const d = dpiOf(e);
                const b = bitmaps[e.photoId];
                return (
                  <div key={e.id} className="rc-card">
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <Thumb file={photo.file} alt="" />
                      <h4 style={{ overflowWrap: "anywhere" }}>{photo.file.name}</h4>
                    </div>
                    <Select label="Print size" value={e.sizeId} options={sizeOptions} onChange={(sizeId) => updateEntry(e.id, { sizeId })} />
                    <div className="rc-fields-2">
                      <CommitNumber label="Copies" value={e.copies} min={0} onCommit={(v) => updateEntry(e.id, { copies: Math.min(200, Math.max(0, Math.round(Number(v) || 0))) })} />
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" style={{ alignSelf: "end" }} onClick={() => updateEntry(e.id, { copies: fillCount(e) })}>
                        Fill the page
                      </button>
                    </div>
                    <span className="tk-muted">
                      {roundTo(sz.w, 1)} × {roundTo(sz.h, 1)} mm{b ? ` · photo ${b.width} × ${b.height} px` : " · opening…"}
                    </span>
                    {d !== null && d < 150 && <span className="rc-badge is-warn" style={{ justifySelf: "start" }}>Only {d} DPI: will look soft</span>}
                    {d !== null && d >= 150 && d < 220 && <span className="rc-badge is-info" style={{ justifySelf: "start" }}>{d} DPI: acceptable</span>}
                    {b && (
                      <details>
                        <summary style={{ cursor: "pointer", fontWeight: 700 }}>Adjust the crop</summary>
                        <div style={{ marginTop: 8 }}>
                          <AdjustFrame file={photo.file} imgW={b.width} imgH={b.height} aspect={sz.w / sz.h} focus={e.focus} onChange={(focus) => updateEntry(e.id, { focus })} />
                        </div>
                      </details>
                    )}
                    <div className="rc-actions">
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => addSize(e)}>
                        Add another size
                      </button>
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => removeEntry(e)}>
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="rc-actions" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="tk-btn tk-btn-ghost tk-btn-sm"
                onClick={() => {
                  setPhotos([]);
                  setEntries([]);
                }}
              >
                Remove all photos
              </button>
            </div>
          </section>
        )}

        {tooBig.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <Note tone="warn">
              {tooBig.length === 1 ? "One size is" : `${tooBig.length} sizes are`} larger than the printable area of {paper.label} (after margins) and was left out. Choose bigger paper, smaller margins or a smaller photo size.
            </Note>
          </div>
        )}

        <section style={{ marginTop: 20 }} aria-label="Sheet preview">
          <h3 style={{ marginTop: 0 }}>Preview</h3>
          <p className="tk-muted">
            {paper.label}, {pageMm.w > pageMm.h ? "landscape" : "portrait"} · {totalPhotos} photo{totalPhotos === 1 ? "" : "s"} on {pageCount} page{pageCount === 1 ? "" : "s"}
            {pageCount > 0 ? ` · ${waste}% of the printable area is unused` : ""}
          </p>
          {pageCount > 1 && (
            <div className="rc-seg" role="group" aria-label="Pages" style={{ marginBottom: 10 }}>
              {layout.pages.map((_, i) => (
                <button key={i} type="button" aria-pressed={i === shownPage} onClick={() => setPage(i)}>
                  Page {i + 1}
                </button>
              ))}
            </div>
          )}
          {pageCount === 0 && <Note>Add photos above to see the sheet. Each photo needs at least one copy.</Note>}
          <div className="rc-sheet" ref={previewHost} style={{ maxWidth: 520 }} />
          <p className="tk-muted">
            When printing, choose paper size {paper.id.toUpperCase()} and set the scale to <strong>Actual size / 100%</strong> (not Fit to page), with margins set to None, so the photos print at exactly the sizes shown.
          </p>
          {notice && <Note tone="warn">{notice}</Note>}
          <div className="rc-actions">
            <button type="button" className="tk-btn" disabled={!!busy || !totalPhotos} onClick={() => void exportPdf()}>
              {busy === "pdf" ? "Making PDF…" : "Download PDF (300 DPI)"}
            </button>
            <button type="button" className="tk-btn tk-btn-ghost" disabled={!!busy || !totalPhotos} onClick={() => void exportJpg()}>
              {busy === "jpg" ? "Making…" : pageCount > 1 ? "Download JPGs (ZIP)" : "Download JPG (300 DPI)"}
            </button>
            <button type="button" className="tk-btn tk-btn-ghost" disabled={!!busy || !totalPhotos} onClick={() => void printNow()}>
              {busy === "print" ? "Preparing…" : "Print"}
            </button>
          </div>
        </section>
      </div>

      <div className="rc-side">
        <section className="rc-group" aria-label="Paper">
          <h3>Paper</h3>
          <Select label="Paper size" value={s.paperId} onChange={(paperId) => patch({ paperId })} options={PAPERS.map((p) => ({ value: p.id, label: p.label }))} />
          <Seg label="Direction" value={s.landscape ? "l" : "p"} onChange={(v) => patch({ landscape: v === "l" })} options={[{ value: "p", label: "Portrait" }, { value: "l", label: "Landscape" }]} />
          <div className="rc-fields-2">
            <CommitNumber label="Margin" value={s.margin} min={0} unit="mm" onCommit={(margin) => patch({ margin })} />
            <CommitNumber label="Gap between photos" value={s.gap} min={0} unit="mm" onCommit={(gap) => patch({ gap })} />
          </div>
          <Seg label="Cut guides" value={s.guides} onChange={(guides) => patch({ guides })} options={[{ value: "none", label: "None" }, { value: "lines", label: "Lines" }, { value: "corners", label: "Corner marks" }]} />
          {s.guides === "corners" && gap < 1.5 && <Note>Corner marks need a gap of at least 2 mm to show.</Note>}
        </section>

        <section className="rc-group" aria-label="New photo size">
          <h3>Size for new photos</h3>
          <Select label="Print size" value={s.sizeId} onChange={(sizeId) => patch({ sizeId })} options={sizeOptions} />
          {s.sizeId === CUSTOM && (
            <div className="rc-fields-2">
              <CommitNumber label="Width" value={s.customW} min={10} max={400} unit="mm" onCommit={(customW) => patch({ customW })} />
              <CommitNumber label="Height" value={s.customH} min={10} max={400} unit="mm" onCommit={(customH) => patch({ customH })} />
            </div>
          )}
          <p className="tk-muted" style={{ margin: 0 }}>
            Each photo can have its own size, and you can add the same photo again at another size to mix sizes on one sheet. A new size applies to photos you add next; change existing ones in their cards.
          </p>
          {fitsPage(sizeOf(s.sizeId), pageMm, margin) ? null : <Note tone="warn">This size does not fit on the paper. Choose bigger paper or a smaller size.</Note>}
        </section>

        <section className="rc-group" aria-label="Captions">
          <h3>Captions</h3>
          <Toggle label="Print the file name under each photo" checked={s.captions} onChange={(captions) => patch({ captions })} hint="Turns off automatic rotating of photos to keep captions upright" />
          {s.captions && <CommitNumber label="Caption size" value={s.captionPt} min={4} max={24} unit="pt" onCommit={(captionPt) => patch({ captionPt })} />}
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setSaved(DEFAULTS)}>
            Reset settings
          </button>
        </section>
      </div>
    </div>
  );
}

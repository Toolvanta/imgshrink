"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileDrop, FileResults, ProgressBar, Slider, useLocalState, type FileResult } from "#shared/ui";
import { formatBytes } from "#shared/core";
import type { OutputType } from "../../lib/resizecrop/browser";
import { coverSourceRect, isUpscale } from "../../lib/resizecrop/geometry";
import { SIZES_UPDATED_LABEL, SOCIAL_PRESETS, presetFileName, presetLabel, validateCustomPreset, type CustomPreset, type SocialPreset } from "../../lib/resizecrop/socialSizes";
import { ColorField, CommitNumber, Note, Seg } from "../_components/resizecrop/controls";
import { FocusFrame, type Focus } from "../_components/resizecrop/FocusFrame";
import { useDelayedEffect, useLoadedImage } from "../_components/resizecrop/hooks";

const ACCEPT = "image/*";
const EXT: Record<OutputType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

type Settings = {
  selected: string[];
  fit: "cover" | "contain";
  bg: "color" | "blur";
  bgColor: string;
  format: OutputType;
  quality: number;
  underLimit: boolean;
  customs: CustomPreset[];
};

const DEFAULTS: Settings = {
  selected: ["instagram-post", "instagram-story", "facebook-post", "x-post", "linkedin-post", "youtube-thumbnail"],
  fit: "cover",
  bg: "blur",
  bgColor: "#ffffff",
  format: "image/jpeg",
  quality: 0.9,
  underLimit: true,
  customs: [],
};

const toPreset = (c: CustomPreset): SocialPreset => ({ id: `custom-${c.id}`, platform: "Custom", name: c.name, w: c.w, h: c.h });
const CENTER: Focus = { x: 0.5, y: 0.5, zoom: 1 };

/** Preview of a contain-mode result for one preset (the image fitted whole, on a colour or blurred background). */
function ContainPreview({ source, preset, bg, bgColor }: { source: ImageBitmap; preset: SocialPreset; bg: "color" | "blur"; bgColor: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDelayedEffect(
    () => {
      let cancelled = false;
      const k = Math.min(1, 320 / Math.max(preset.w, preset.h));
      import("../../lib/resizecrop/render").then(({ renderFit }) => {
        if (cancelled) return;
        renderFit(source, Math.max(2, Math.round(preset.w * k)), Math.max(2, Math.round(preset.h * k)), { method: "bilinear", sharpen: 0, fit: "contain", bg, bgColor }).then((c) => {
          if (cancelled) return;
          c.style.width = "100%";
          c.style.height = "auto";
          c.setAttribute("role", "img");
          c.setAttribute("aria-label", `${presetLabel(preset)} preview`);
          ref.current?.replaceChildren(c);
        });
      });
      return () => {
        cancelled = true;
      };
    },
    [source, preset, bg, bgColor],
    100,
  );
  return <div ref={ref} className="rc-checker" style={{ maxWidth: preset.h > preset.w * 1.3 ? 170 : undefined }} />;
}

export function Workspace() {
  const [saved, setSaved] = useLocalState<Settings>("rc.social.v1", DEFAULTS);
  const s = useMemo<Settings>(() => ({ ...DEFAULTS, ...saved, customs: saved.customs ?? [] }), [saved]);
  const [file, setFile] = useState<File | null>(null);
  const img = useLoadedImage(file);
  const iw = img.loaded?.width ?? 0;
  const ih = img.loaded?.height ?? 0;
  const [focus, setFocus] = useState<Record<string, Focus>>({});
  const [results, setResults] = useState<FileResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ name: string; w: number | ""; h: number | "" }>({ name: "", w: 1080, h: 1080 });
  const abort = useRef<AbortController | null>(null);

  const all = useMemo(() => [...SOCIAL_PRESETS, ...s.customs.map(toPreset)], [s.customs]);
  const chosen = all.filter((p) => s.selected.includes(p.id));
  const platforms = useMemo(() => [...new Set(all.map((p) => p.platform))], [all]);
  const patch = (p: Partial<Settings>) => {
    setSaved({ ...s, ...p });
    setResults([]);
  };
  const toggle = (id: string) => patch({ selected: s.selected.includes(id) ? s.selected.filter((x) => x !== id) : [...s.selected, id] });
  const togglePlatform = (platform: string) => {
    const ids = all.filter((p) => p.platform === platform).map((p) => p.id);
    const allOn = ids.every((id) => s.selected.includes(id));
    patch({ selected: allOn ? s.selected.filter((id) => !ids.includes(id)) : [...new Set([...s.selected, ...ids])] });
  };

  // A new image starts with centred focal points and clears old results.
  useEffect(() => {
    const t = setTimeout(() => {
      setFocus({});
      setResults([]);
    }, 0);
    return () => clearTimeout(t);
  }, [file]);

  const addCustom = () => {
    const w = Number(draft.w);
    const h = Number(draft.h);
    const err = validateCustomPreset(draft.name, w, h);
    setFormError(err);
    if (err) return;
    const id = `${Date.now().toString(36)}`;
    patch({ customs: [...s.customs, { id, name: draft.name.trim(), w, h }], selected: [...s.selected, `custom-${id}`] });
    setDraft({ name: "", w: 1080, h: 1080 });
  };
  const removeCustom = (id: string) => patch({ customs: s.customs.filter((c) => c.id !== id), selected: s.selected.filter((x) => x !== `custom-${id}`) });

  const make = async () => {
    if (!file || !chosen.length) return;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setBusy(true);
    setDone(0);
    setResults([]);
    const out: FileResult[] = [];
    const [{ encodeUnder, loadBitmap }, { flatten, guardMemory, renderFit }] = await Promise.all([
      import("../../lib/resizecrop/browser"),
      import("../../lib/resizecrop/render"),
    ]);
    let loaded: Awaited<ReturnType<typeof loadBitmap>> | null = null;
    try {
      loaded = await loadBitmap(file);
      const { bitmap } = loaded;
      for (const p of chosen) {
        if (ctl.signal.aborted) break;
        const name = presetFileName(file.name, p.id, EXT[s.format]);
        try {
          guardMemory(p.w, p.h);
          const f = focus[p.id] ?? CENTER;
          let canvas = await renderFit(bitmap, p.w, p.h, { method: "lanczos", sharpen: 0, signal: ctl.signal, fit: s.fit, focus: { x: f.x, y: f.y }, zoom: f.zoom, bg: s.bg, bgColor: s.bgColor });
          if (s.format === "image/jpeg") canvas = flatten(canvas, s.bgColor);
          const enc = await encodeUnder(canvas, s.format, s.quality, s.underLimit ? p.maxBytes : undefined);
          const notes = [`${p.w} × ${p.h}`];
          if (p.maxBytes && s.underLimit) notes.push(enc.fits ? `under ${formatBytes(p.maxBytes)}` : `still over the ${formatBytes(p.maxBytes)} limit`);
          if (enc.quality < s.quality) notes.push(`quality lowered to ${Math.round(enc.quality * 100)}%`);
          out.push({ id: p.id, name, originalSize: file.size, blob: enc.blob, note: notes.join(" · ") });
        } catch (e) {
          if (isAbort(e)) break;
          out.push({ id: p.id, name, error: e instanceof Error ? e.message : "Could not make this size." });
        }
        setDone(out.length);
        setResults([...out]);
      }
    } catch (e) {
      out.push({ id: "load", name: file.name, error: e instanceof Error ? e.message : "Could not open this image." });
      setResults([...out]);
    } finally {
      loaded?.bitmap.close();
      setBusy(false);
    }
  };

  const png = file?.type === "image/png";

  return (
    <div>
      <FileDrop accept={ACCEPT} multiple={false} onFiles={(f) => setFile(f[0] ?? null)} pasteFromClipboard label="Drop one photo to resize for every platform" hint="JPG, PNG, WebP, GIF, AVIF · files stay on your device" />
      {img.error && <Note tone="warn">{img.error}</Note>}

      <section className="rc-group" aria-label="Choose sizes" style={{ marginTop: 20 }}>
        <h3>1. Choose sizes</h3>
        <p className="tk-muted" style={{ margin: 0 }}>
          Sizes last checked {SIZES_UPDATED_LABEL}. Platforms change them from time to time: if one is missing or out of date, add it below.
        </p>
        {platforms.map((pl) => {
          const list = all.filter((p) => p.platform === pl);
          return (
            <fieldset key={pl} style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 800, marginBottom: 6 }}>
                {pl}{" "}
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => togglePlatform(pl)}>
                  {list.every((p) => s.selected.includes(p.id)) ? "Clear" : "Select all"}
                </button>
              </legend>
              <div className="rc-presetgrid">
                {list.map((p) => (
                  <label key={p.id}>
                    <input type="checkbox" checked={s.selected.includes(p.id)} onChange={() => toggle(p.id)} />
                    <span>
                      {p.name}
                      <small>
                        {p.w} × {p.h}
                      </small>
                    </span>
                    {pl === "Custom" && (
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" aria-label={`Delete ${p.name}`} onClick={(e) => { e.preventDefault(); removeCustom(p.id.replace("custom-", "")); }}>
                        ×
                      </button>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
        <details>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Add a custom size</summary>
          <div className="rc-fields-4" style={{ marginTop: 10 }}>
            <label className="tk-field">
              <span className="tk-field-label">Name</span>
              <span className="tk-field-control">
                <input type="text" value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Blog header" />
              </span>
            </label>
            <CommitNumber label="Width" value={draft.w} onCommit={(w) => setDraft({ ...draft, w })} unit="px" />
            <CommitNumber label="Height" value={draft.h} onCommit={(h) => setDraft({ ...draft, h })} unit="px" />
          </div>
          <div className="rc-actions" style={{ marginTop: 10 }}>
            <button type="button" className="tk-btn tk-btn-ghost" onClick={addCustom}>
              Save size
            </button>
          </div>
          {formError && <Note tone="warn">{formError}</Note>}
        </details>
      </section>

      <section className="rc-group" aria-label="Fit and output" style={{ marginTop: 16 }}>
        <h3>2. Fit and output</h3>
        <Seg
          label="When the shape differs from your photo"
          value={s.fit}
          onChange={(fit) => patch({ fit })}
          options={[
            { value: "cover", label: "Cover (crop, choose focal point)" },
            { value: "contain", label: "Contain (whole photo, fill the rest)" },
          ]}
        />
        {png && s.fit === "cover" && <Note>Transparent PNG logos usually look best with Contain on a solid colour.</Note>}
        {s.fit === "contain" && (
          <>
            <Seg label="Background" value={s.bg} onChange={(bg) => patch({ bg })} options={[{ value: "blur", label: "Blurred photo" }, { value: "color", label: "Solid colour" }]} />
            {(s.bg === "color" || s.format === "image/jpeg") && <ColorField label="Colour" value={s.bgColor} onChange={(bgColor) => patch({ bgColor })} />}
          </>
        )}
        <Seg
          label="Format"
          value={s.format}
          onChange={(format) => patch({ format })}
          options={[
            { value: "image/jpeg", label: "JPG" },
            { value: "image/png", label: "PNG" },
            { value: "image/webp", label: "WebP" },
          ]}
        />
        {s.format !== "image/png" && <Slider label="Quality" value={Math.round(s.quality * 100)} min={50} max={100} unit="%" onChange={(v) => patch({ quality: v / 100 })} />}
        <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input type="checkbox" checked={s.underLimit} onChange={(e) => patch({ underLimit: e.target.checked })} style={{ width: 20, height: 20 }} />
          <span>Keep files under platform upload limits (lowers quality if needed)</span>
        </label>
      </section>

      {img.loaded && img.url && (
        <section style={{ marginTop: 20 }} aria-label="Preview of every size">
          <h3>3. Check each size</h3>
          <p className="tk-muted">
            {s.fit === "cover"
              ? "Drag a picture to choose which part stays in view, or focus it and use the arrow keys; plus and minus zoom. Dashed outlines show areas apps may cover."
              : "Contain keeps the whole photo and fills the rest of each size."}
          </p>
          {chosen.length === 0 && <Note>Pick at least one size above.</Note>}
          <div className="rc-cards">
            {chosen.map((p) => {
              const f = focus[p.id] ?? CENTER;
              const src = coverSourceRect(iw, ih, p.w, p.h, f, s.fit === "cover" ? f.zoom : 1);
              const soft = isUpscale(iw, ih, p.w, p.h, s.fit) || (s.fit === "cover" && p.w > src.w + 1e-6);
              const safe = p.safe;
              return (
                <div key={p.id} className="rc-card">
                  <h4>{presetLabel(p)}</h4>
                  {s.fit === "cover" ? (
                    <FocusFrame url={img.url as string} imgW={iw} imgH={ih} aspect={p.w / p.h} focus={f} onChange={(nf) => { setFocus({ ...focus, [p.id]: nf }); setResults([]); }} label={`${presetLabel(p)} framing`} maxWidth={p.h > p.w * 1.3 ? 170 : undefined}>
                      {safe && <span className="rc-overlay rc-safe" style={{ left: `${safe.x * 100}%`, top: `${safe.y * 100}%`, width: `${safe.w * 100}%`, height: `${safe.h * 100}%` }} title={safe.label} />}
                      {p.circle && <span className="rc-circlemask" />}
                    </FocusFrame>
                  ) : (
                    img.loaded && <ContainPreview source={img.loaded.bitmap} preset={p} bg={s.bg} bgColor={s.bgColor} />
                  )}
                  <span className="tk-muted">
                    {p.w} × {p.h} px{p.maxBytes ? ` · limit ${formatBytes(p.maxBytes)}` : ""}
                  </span>
                  {safe && <span className="tk-muted">{safe.label}</span>}
                  {soft && <span className="rc-badge is-warn" style={{ justifySelf: "start" }}>Enlarged: may look soft</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {file && (
        <div className="rc-actions" style={{ marginTop: 20 }}>
          <button type="button" className="tk-btn" disabled={busy || !chosen.length || !img.loaded} onClick={() => void make()}>
            {busy ? "Resizing…" : `Make ${chosen.length} size${chosen.length === 1 ? "" : "s"}`}
          </button>
          <button type="button" className="tk-btn tk-btn-ghost" onClick={() => { abort.current?.abort(); setFile(null); }}>
            Remove photo
          </button>
        </div>
      )}
      {busy && <ProgressBar value={done} max={chosen.length} label={`Making ${done} of ${chosen.length}…`} onCancel={() => abort.current?.abort()} />}
      <FileResults items={results} zipName="social-sizes.zip" />
    </div>
  );
}

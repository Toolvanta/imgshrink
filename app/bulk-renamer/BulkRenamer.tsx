"use client";

import { useMemo, useState } from "react";
import { downloadBlob, formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop, Select, Toggle } from "#shared/ui";
import { readJpegDateTaken } from "../../lib/exifCopy";
import { previewRenameBatch, sortRenameIndices, type CaseMode, type RenameItemInput, type SortMode } from "../../lib/renamePro";

type LoadedFile = RenameItemInput & { file: File };

export function BulkRenamer() {
  const [items, setItems] = useState<LoadedFile[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("upload");
  const [pattern, setPattern] = useState("{date}-{name}-{n}");
  const [start, setStart] = useState(1);
  const [padWidth, setPadWidth] = useState(3);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [useRegex, setUseRegex] = useState(false);
  const [caseMode, setCaseMode] = useState<CaseMode>("lower");
  const [spaceDash, setSpaceDash] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const onDrop = async (files: File[]) => {
    if (!files.length) return;
    trackEvent("tool_start", { tool: "bulk-renamer" });
    const next: LoadedFile[] = await Promise.all(
      files.map(async (f) => {
        let exifDate: Date | null = null;
        if (/jpe?g$/i.test(f.name) || f.type === "image/jpeg") {
          try {
            const head = new Uint8Array(await f.slice(0, 65536).arrayBuffer());
            exifDate = readJpegDateTaken(head);
          } catch {
            exifDate = null;
          }
        }
        return { file: f, name: f.name, lastModified: f.lastModified, size: f.size, exifDate };
      }),
    );
    setItems((prev) => [...prev, ...next]);
  };

  const ordered = useMemo(() => {
    const idxs = sortRenameIndices(items, sortMode);
    return idxs.map((i) => items[i]);
  }, [items, sortMode]);

  const preview = useMemo(
    () =>
      previewRenameBatch(ordered, {
        pattern,
        start,
        padWidth,
        find,
        replace,
        useRegex,
        caseMode,
        spaceChar: spaceDash ? "-" : null,
      }),
    [caseMode, find, ordered, padWidth, pattern, replace, spaceDash, start, useRegex],
  );

  const downloadZip = async () => {
    if (!ordered.length || preview.conflicts.length > 0 || preview.regexError) return;
    setDownloading(true);
    try {
      const { zipBlobs } = await import("#shared/core");
      const zip = await zipBlobs(
        ordered.map((it, i) => ({ name: preview.outputs[i], blob: it.file })),
      );
      downloadBlob(zip, "renamed-files.zip");
      trackEvent("tool_download", { tool: "bulk-renamer", type: "zip" });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.65rem" }}>
          <Field label="Name pattern" hint="Tokens: {name}, {n}, {date}, {year}, {month}">
            <input type="text" value={pattern} onChange={(e) => setPattern(e.target.value)} />
          </Field>
          <Select
            label="Sort order"
            value={sortMode}
            options={[
              { value: "upload", label: "Upload order" },
              { value: "exif-asc", label: "EXIF Date Taken (oldest first)" },
              { value: "exif-desc", label: "EXIF Date Taken (newest first)" },
              { value: "name-asc", label: "Original filename (A to Z)" },
              { value: "name-desc", label: "Original filename (Z to A)" },
              { value: "size-desc", label: "Largest file size first" },
            ]}
            onChange={(v) => setSortMode(v as SortMode)}
          />
          <Select
            label="Letter case"
            value={caseMode}
            options={[
              { value: "lower", label: "lowercase" },
              { value: "upper", label: "UPPERCASE" },
              { value: "title", label: "Title Case" },
              { value: "keep", label: "Keep original case" },
            ]}
            onChange={(v) => setCaseMode(v as CaseMode)}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem" }}>
          <Field label="Find in filename">
            <input type="text" value={find} onChange={(e) => setFind(e.target.value)} placeholder="e.g. IMG_" />
          </Field>
          <Field label="Replace with">
            <input type="text" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="e.g. product-" />
          </Field>
          <Field label="Start #">
            <input type="number" min={0} max={99999} value={start} onChange={(e) => setStart(Math.max(0, Number(e.target.value) || 0))} />
          </Field>
          <Field label="Zero-pad width">
            <input type="number" min={1} max={6} value={padWidth} onChange={(e) => setPadWidth(Math.min(6, Math.max(1, Number(e.target.value) || 1)))} />
          </Field>
        </div>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Toggle label="Treat Find as RegExp" checked={useRegex} onChange={setUseRegex} />
          <Toggle label="Replace spaces with hyphens (-)" checked={spaceDash} onChange={setSpaceDash} />
        </div>
      </div>

      <FileDrop
        accept="*/*"
        allowFolders={true}
        label="Drop images or files to batch rename cleanly"
        hint="Reads JPEG EXIF DateTaken offline. Original files remain untouched."
        onFiles={(fs) => void onDrop(fs)}
      />

      {preview.regexError && (
        <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>
          Regex error: {preview.regexError}
        </p>
      )}
      {preview.conflicts.length > 0 && (
        <p role="alert" style={{ color: "var(--tk-bad, #dc2626)", margin: 0 }}>
          Duplicate output filename conflict: {preview.conflicts.slice(0, 3).join(", ")} (add {`{n}`} to make every file unique).
        </p>
      )}

      {ordered.length > 0 && (
        <div style={{ display: "grid", gap: "0.65rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <strong>Previewing {ordered.length} files</strong>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                className="tk-btn"
                disabled={downloading || preview.conflicts.length > 0 || Boolean(preview.regexError)}
                onClick={() => void downloadZip()}
              >
                {downloading ? "Zipping..." : "Download renamed ZIP"}
              </button>
              <button type="button" className="tk-btn tk-btn-ghost" onClick={() => setItems([])}>
                Clear
              </button>
            </div>
          </div>

          <div className="tk-table-wrap" style={{ maxHeight: "280px", overflowY: "auto" }}>
            <table className="tk-table">
              <thead>
                <tr>
                  <th>Original name</th>
                  <th>New name</th>
                  <th>Date source</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((it, idx) => (
                  <tr key={`${it.name}-${idx}`}>
                    <td>{it.name} ({formatBytes(it.size)})</td>
                    <td><strong>{preview.outputs[idx]}</strong></td>
                    <td>{it.exifDate ? `EXIF ${it.exifDate.toISOString().slice(0, 10)}` : new Date(it.lastModified).toISOString().slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

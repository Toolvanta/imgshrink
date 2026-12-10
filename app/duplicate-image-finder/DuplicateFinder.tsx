"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { downloadBlob, formatBytes, trackEvent } from "#shared/core";
import { FileDrop, ProgressBar, Slider } from "#shared/ui";
import { dHash, groupSimilar } from "../../lib/dhash";

type ScannedPhoto = {
  id: string;
  file: File;
  name: string;
  size: number;
  lastModified: number;
  w: number;
  h: number;
  hash: string;
  url: string;
};

async function computeHashMainThread(file: File): Promise<{ w: number; h: number; hash: string }> {
  const bmp = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    c.width = 9;
    c.height = 8;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(bmp, 0, 0, 9, 8);
    const { data } = ctx.getImageData(0, 0, 9, 8);
    const luma: number[] = [];
    for (let i = 0; i < 72; i++) {
      const p = i * 4;
      luma.push(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114);
    }
    return { w: bmp.width, h: bmp.height, hash: dHash(luma) };
  } finally {
    bmp.close();
  }
}

export function DuplicateFinder() {
  const [scanned, setScanned] = useState<ScannedPhoto[]>([]);
  const [threshold, setThreshold] = useState(4);
  const [keptIds, setKeptIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setProg({ done: 0, total: files.length });
    trackEvent("tool_start", { tool: "duplicate-image-finder" });
    const started = performance.now();

    let worker: Worker | null = null;
    try {
      if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
        worker = new Worker(new URL("../../lib/dhash.worker.ts", import.meta.url));
      }
    } catch {
      worker = null;
    }

    const hashViaWorker = (id: string, f: File) =>
      new Promise<{ w: number; h: number; hash: string }>((resolve, reject) => {
        if (!worker) {
          reject(new Error("No worker"));
          return;
        }
        const onMsg = (ev: MessageEvent<{ id: string; width: number; height: number; hashHex: string; error?: string }>) => {
          if (ev.data.id !== id) return;
          worker?.removeEventListener("message", onMsg);
          if (ev.data.error) reject(new Error(ev.data.error));
          else resolve({ w: ev.data.width, h: ev.data.height, hash: ev.data.hashHex });
        };
        worker.addEventListener("message", onMsg);
        void f.arrayBuffer().then((buffer) => {
          worker?.postMessage({ id, buffer, type: f.type }, [buffer]);
        });
      });

    const added: ScannedPhoto[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const id = `${Date.now()}-${i}-${f.name}`;
      try {
        const res = worker ? await hashViaWorker(id, f).catch(() => computeHashMainThread(f)) : await computeHashMainThread(f);
        const url = URL.createObjectURL(f);
        urlsRef.current.push(url);
        added.push({
          id,
          file: f,
          name: f.name,
          size: f.size,
          lastModified: f.lastModified,
          w: res.w,
          h: res.h,
          hash: res.hash,
          url,
        });
      } catch {
        // skip unreadable non-image files cleanly
      }
      setProg({ done: i + 1, total: files.length });
    }
    worker?.terminate();

    setScanned((prev) => {
      const merged = [...prev, ...added];
      setKeptIds(new Set(merged.map((m) => m.id)));
      return merged;
    });
    setBusy(false);
    trackEvent("tool_complete", {
      tool: "duplicate-image-finder",
      file_count: added.length,
      duration_ms: Math.round(performance.now() - started),
    });
  };

  const groups = useMemo(() => {
    const idxs = groupSimilar(scanned.map((s) => s.hash), threshold);
    return idxs.map((g) => g.map((i) => scanned[i]));
  }, [scanned, threshold]);

  const keepBestPerGroup = (strategy: "largest" | "newest") => {
    const next = new Set(scanned.map((s) => s.id));
    for (const grp of groups) {
      const sorted = [...grp].sort((a, b) =>
        strategy === "largest" ? b.w * b.h - a.w * a.h || b.size - a.size : b.lastModified - a.lastModified,
      );
      sorted.slice(1).forEach((dup) => next.delete(dup.id));
    }
    setKeptIds(next);
  };

  const toggleKeep = (id: string) => {
    setKeptIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exportKeepersZip = async () => {
    const keepers = scanned.filter((s) => keptIds.has(s.id));
    if (!keepers.length) return;
    const { zipBlobs } = await import("#shared/core");
    const zip = await zipBlobs(keepers.map((k) => ({ name: k.name, blob: k.file })));
    downloadBlob(zip, "unique-keepers.zip");
    trackEvent("tool_download", { tool: "duplicate-image-finder", type: "zip" });
  };

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <FileDrop
        accept="image/*"
        allowFolders={true}
        label="Drop a folder of photos to scan for exact & burst duplicates"
        hint="Runs 64-bit dHash comparison in a Web Worker. Files never leave your computer."
        onFiles={(fs) => void addFiles(fs)}
      />

      {busy && <ProgressBar value={prog.done} max={Math.max(1, prog.total)} />}

      {scanned.length > 0 && (
        <div style={{ display: "grid", gap: "0.75rem", padding: "0.9rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)", background: "var(--tk-surface)" }}>
          <Slider
            label="Similarity sensitivity (Hamming bits)"
            min={0}
            max={12}
            value={threshold}
            onChange={setThreshold}
            hint="0 = identical copies only | 4 = compressed copies | 8-12 = near-duplicate burst shots"
          />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="tk-btn tk-btn-ghost" onClick={() => keepBestPerGroup("largest")}>
              Auto-keep largest per group
            </button>
            <button type="button" className="tk-btn tk-btn-ghost" onClick={() => keepBestPerGroup("newest")}>
              Auto-keep newest per group
            </button>
            <button type="button" className="tk-btn" disabled={keptIds.size === 0} onClick={() => void exportKeepersZip()}>
              Export {keptIds.size} kept photos (.zip)
            </button>
            <button
              type="button"
              className="tk-btn tk-btn-ghost"
              onClick={() => {
                urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
                urlsRef.current = [];
                setScanned([]);
                setKeptIds(new Set());
              }}
            >
              Clear
            </button>
          </div>
          <small className="tk-muted">
            Browsers run sandboxed for safety and cannot delete files directly off your disk; untick duplicate copies
            above and export your clean unique set cleanly as a ZIP.
          </small>
        </div>
      )}

      {scanned.length > 0 && groups.length === 0 && !busy && (
        <p className="tk-muted">
          Scanned {scanned.length} images with sensitivity {threshold} — no duplicate or burst pairs found.
        </p>
      )}

      {groups.map((grp, gi) => (
        <div key={gi} style={{ display: "grid", gap: "0.6rem", padding: "0.85rem", border: "1px solid var(--tk-border)", borderRadius: "var(--tk-radius)" }}>
          <strong>Duplicate Group #{gi + 1} ({grp.length} photos)</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "0.65rem" }}>
            {grp.map((item) => {
              const kept = keptIds.has(item.id);
              return (
                <div
                  key={item.id}
                  style={{
                    display: "grid",
                    gap: "0.35rem",
                    padding: "0.5rem",
                    borderRadius: "var(--tk-radius-sm)",
                    border: `2px solid ${kept ? "var(--tk-brand)" : "var(--tk-border)"}`,
                    opacity: kept ? 1 : 0.58,
                  }}
                >
                  <img src={item.url} alt={item.name} style={{ width: "100%", height: "110px", objectFit: "cover", borderRadius: "4px" }} />
                  <strong style={{ fontSize: "0.8rem", wordBreak: "break-word" }}>{item.name}</strong>
                  <span className="tk-muted" style={{ fontSize: "0.75rem" }}>
                    {item.w} x {item.h} px | {formatBytes(item.size)}
                  </span>
                  <button
                    type="button"
                    className={kept ? "tk-btn" : "tk-btn tk-btn-ghost"}
                    style={{ minHeight: "30px", fontSize: "0.78rem" }}
                    onClick={() => toggleKeep(item.id)}
                  >
                    {kept ? "Keeping" : "Excluded"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

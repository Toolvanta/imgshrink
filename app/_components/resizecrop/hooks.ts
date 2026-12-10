"use client";

import { useEffect, useRef, useState } from "react";
import type { Loaded } from "../../../lib/resizecrop/browser";

/** Object URL for a blob that is revoked when the blob changes or the component unmounts. */
export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [entry, setEntry] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!blob) return undefined;
    const url = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntry({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return blob && entry?.blob === blob ? entry.url : null;
}

export type LoadedImage = { loaded: Loaded | null; url: string | null; error: string | null; loading: boolean };

/** Decodes a file (EXIF applied) and exposes the bitmap plus a preview URL; frees both on change. */
export function useLoadedImage(file: File | null): LoadedImage {
  const [state, setState] = useState<{ file: File; loaded: Loaded | null; error: string | null } | null>(null);
  const url = useObjectUrl(file);
  useEffect(() => {
    if (!file) return undefined;
    let cancelled = false;
    let result: Loaded | null = null;
    import("../../../lib/resizecrop/browser")
      .then((m) => m.loadBitmap(file))
      .then(
      (l) => {
        if (cancelled) {
          l.bitmap.close();
          return;
        }
        result = l;
        setState({ file, loaded: l, error: null });
      },
      (e: unknown) => {
        if (!cancelled) setState({ file, loaded: null, error: e instanceof Error ? e.message : "Could not open this image." });
      },
    );
    return () => {
      cancelled = true;
      result?.bitmap.close();
    };
  }, [file]);
  const current = file && state?.file === file ? state : null;
  return { loaded: current?.loaded ?? null, url: file ? url : null, error: current?.error ?? null, loading: !!file && !current };
}

/** Runs `fn` after `delay` ms of no changes to `deps`; the cleanup it returns runs before the next run. */
export function useDelayedEffect(fn: () => (() => void) | undefined, deps: unknown[], delay = 120): void {
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    const t = setTimeout(() => {
      cleanup = fn();
    }, delay);
    return () => {
      clearTimeout(t);
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type BitmapItem = { id: number; file: File };

/** Decodes several files (EXIF applied) and keeps the bitmaps while their files are in the list; frees them afterwards. */
export function useBitmaps(items: BitmapItem[]): { bitmaps: Record<number, Loaded>; errors: Record<number, string> } {
  const [loaded, setLoaded] = useState<Record<number, Loaded>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const started = useRef(new Set<number>());
  const live = useRef<Record<number, Loaded>>({});
  const ids = items.map((i) => i.id).join(",");

  useEffect(() => {
    for (const it of items) {
      if (started.current.has(it.id)) continue;
      started.current.add(it.id);
      import("../../../lib/resizecrop/browser")
        .then((m) => m.loadBitmap(it.file))
        .then(
        (l) => {
          live.current[it.id] = l;
          setLoaded((prev) => ({ ...prev, [it.id]: l }));
        },
        (e: unknown) => setErrors((prev) => ({ ...prev, [it.id]: e instanceof Error ? e.message : "Could not open this image." })),
      );
    }
    // Free the pictures of files that were removed.
    const present = new Set(items.map((i) => i.id));
    for (const key of Object.keys(live.current)) {
      const id = Number(key);
      if (!present.has(id)) {
        live.current[id].bitmap.close();
        live.current = Object.fromEntries(Object.entries(live.current).filter(([k]) => Number(k) !== id));
        started.current.delete(id);
        Promise.resolve().then(() => setLoaded((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => Number(k) !== id))));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  useEffect(() => {
    return () => {
      for (const l of Object.values(live.current)) l.bitmap.close();
    };
  }, []);

  return { bitmaps: loaded, errors };
}

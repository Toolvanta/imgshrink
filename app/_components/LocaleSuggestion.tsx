"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LOCALES, safeStorage } from "#shared/core";

const STORAGE_KEY = "imgshrink:locale";

/**
 * Dismissible client banner on English pages when the browser prefers a supported non-English locale.
 */
export function LocaleSuggestion({ currentPath = "/" }: { currentPath?: string }) {
  const [suggested, setSuggested] = useState<{ code: string; nativeName: string } | null>(null);

  useEffect(() => {
    const saved = safeStorage.get(STORAGE_KEY);
    if (saved) return;
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const raw of langs) {
      const code = raw?.toLowerCase().split("-")[0];
      if (!code || code === "en") continue;
      const meta = LOCALES.find((l) => l.code === code);
      if (meta) {
        queueMicrotask(() => setSuggested({ code: meta.code, nativeName: meta.nativeName }));
        break;
      }
    }
  }, []);

  if (!suggested) return null;

  const targetHref = currentPath === "/" ? `/${suggested.code}/` : `/${suggested.code}${currentPath}`;

  return (
    <div
      role="region"
      aria-label="Language suggestion"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "0.75rem",
        padding: "0.55rem 0.9rem",
        marginBottom: "0.75rem",
        borderRadius: "var(--tk-radius-sm)",
        border: "1px solid var(--tk-border)",
        background: "var(--tk-brand-soft)",
        fontSize: "0.875rem",
        flexWrap: "wrap",
      }}
    >
      <span>Available in {suggested.nativeName}</span>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <Link
          href={targetHref}
          className="tk-btn"
          style={{ minHeight: "30px", padding: "0.2rem 0.65rem", fontSize: "0.8125rem" }}
          onClick={() => safeStorage.set(STORAGE_KEY, suggested.code)}
        >
          Open {suggested.nativeName}
        </Link>
        <button
          type="button"
          className="tk-btn tk-btn-ghost"
          style={{ minHeight: "30px", padding: "0.2rem 0.55rem", fontSize: "0.8125rem" }}
          onClick={() => {
            safeStorage.set(STORAGE_KEY, "en-dismissed");
            setSuggested(null);
          }}
        >
          Keep English
        </button>
      </div>
    </div>
  );
}

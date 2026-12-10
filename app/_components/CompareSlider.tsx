"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CompareSliderProps = {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  width?: number;
  height?: number;
};

/** Interactive before/after comparison slider with optional 1x/2x zoom toggle. */
export function CompareSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Before",
  afterLabel = "After",
  width,
  height,
}: CompareSliderProps) {
  const [pos, setPos] = useState(50);
  const [zoom, setZoom] = useState(1);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, Math.round(pct))));
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragging.current) updateFromClientX(e.clientX);
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [updateFromClientX]);

  return (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.8125rem", color: "var(--tk-muted)" }}>
          Drag divider or use arrow keys ({pos}% / {100 - pos}%)
        </span>
        <button
          type="button"
          className="tk-btn tk-btn-ghost"
          style={{ minHeight: "32px", padding: "0.25rem 0.65rem", fontSize: "0.8125rem" }}
          onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
        >
          {zoom === 1 ? "Zoom 2x" : "Reset 1x"}
        </button>
      </div>

      <div
        ref={boxRef}
        role="slider"
        tabIndex={0}
        aria-label="Before and after image comparison"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pos}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setPos((p) => Math.max(0, p - 5));
          if (e.key === "ArrowRight") setPos((p) => Math.min(100, p + 5));
        }}
        onPointerDown={(e) => {
          dragging.current = true;
          updateFromClientX(e.clientX);
        }}
        style={{
          position: "relative",
          width: "100%",
          maxHeight: "420px",
          aspectRatio: width && height ? `${width} / ${height}` : "16 / 10",
          overflow: zoom > 1 ? "auto" : "hidden",
          borderRadius: "var(--tk-radius)",
          border: "1px solid var(--tk-border)",
          background:
            "repeating-conic-gradient(rgba(128,128,128,0.14) 0% 25%, transparent 0% 50%) 50% / 16px 16px",
          cursor: "ew-resize",
          userSelect: "none",
        }}
      >
        <div
          style={{
            position: "relative",
            width: `${zoom * 100}%`,
            height: `${zoom * 100}%`,
          }}
        >
          <img
            src={afterUrl}
            alt={afterLabel}
            draggable={false}
            style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              clipPath: `inset(0 ${100 - pos}% 0 0)`,
              pointerEvents: "none",
            }}
          >
            <img
              src={beforeUrl}
              alt={beforeLabel}
              draggable={false}
              style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
            />
          </div>
        </div>

        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${pos}%`,
            width: "2px",
            background: "var(--tk-brand)",
            boxShadow: "0 0 0 1px rgba(0,0,0,0.45)",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "28px",
              height: "28px",
              borderRadius: "999px",
              background: "var(--tk-brand)",
              color: "var(--tk-brand-fg)",
              display: "grid",
              placeItems: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
              boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
            }}
          >
            ||
          </span>
        </div>

        <span
          style={{
            position: "absolute",
            top: "8px",
            left: "8px",
            padding: "2px 8px",
            borderRadius: "999px",
            background: "rgba(0,0,0,0.68)",
            color: "#fff",
            fontSize: "0.75rem",
            pointerEvents: "none",
          }}
        >
          {beforeLabel}
        </span>
        <span
          style={{
            position: "absolute",
            top: "8px",
            right: "8px",
            padding: "2px 8px",
            borderRadius: "999px",
            background: "rgba(0,0,0,0.68)",
            color: "#fff",
            fontSize: "0.75rem",
            pointerEvents: "none",
          }}
        >
          {afterLabel}
        </span>
      </div>
    </div>
  );
}

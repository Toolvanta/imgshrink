"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { clamp, coverSourceRect } from "../../../lib/resizecrop/geometry";

export type Focus = { x: number; y: number; zoom: number };

/**
 * A frame with a fixed aspect ratio showing the image in "cover" mode.
 * Drag (mouse or touch) to choose which part stays in view; arrow keys nudge, + and - zoom.
 * `children` render on top (safe zones, guide lines).
 */
export function FocusFrame({
  url,
  imgW,
  imgH,
  aspect,
  focus,
  onChange,
  label,
  maxZoom = 4,
  children,
  maxWidth,
}: {
  url: string;
  imgW: number;
  imgH: number;
  /** Frame width divided by height. */
  aspect: number;
  focus: Focus;
  onChange: (f: Focus) => void;
  label: string;
  maxZoom?: number;
  children?: ReactNode;
  maxWidth?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const src = coverSourceRect(imgW, imgH, aspect * 1000, 1000, focus, focus.zoom);

  const down = (e: RPointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, fx: focus.x, fy: focus.y };
  };
  const move = (e: RPointerEvent) => {
    const s = start.current;
    const el = ref.current;
    if (!s || !el) return;
    const box = el.getBoundingClientRect();
    // Movement in frame pixels -> source pixels -> 0..1 focus units (dragging right shows content further left).
    const dxSrc = ((e.clientX - s.x) / box.width) * src.w;
    const dySrc = ((e.clientY - s.y) / box.height) * src.h;
    onChange({ ...focus, x: clamp(s.fx - dxSrc / imgW, 0, 1), y: clamp(s.fy - dySrc / imgH, 0, 1) });
  };
  const up = () => {
    start.current = null;
  };
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === "ArrowLeft") onChange({ ...focus, x: clamp(focus.x - step, 0, 1) });
    else if (e.key === "ArrowRight") onChange({ ...focus, x: clamp(focus.x + step, 0, 1) });
    else if (e.key === "ArrowUp") onChange({ ...focus, y: clamp(focus.y - step, 0, 1) });
    else if (e.key === "ArrowDown") onChange({ ...focus, y: clamp(focus.y + step, 0, 1) });
    else if (e.key === "+" || e.key === "=") onChange({ ...focus, zoom: clamp(focus.zoom + 0.1, 1, maxZoom) });
    else if (e.key === "-") onChange({ ...focus, zoom: clamp(focus.zoom - 0.1, 1, maxZoom) });
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={ref}
      className="rc-focus"
      style={{ aspectRatio: String(aspect), maxWidth }}
      tabIndex={0}
      role="group"
      aria-label={`${label}. Drag to reposition, arrow keys to nudge, plus and minus to zoom.`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <img
        src={url}
        alt=""
        draggable={false}
        style={{ width: `${(imgW / src.w) * 100}%`, left: `${(-src.x / src.w) * 100}%`, top: `${(-src.y / src.h) * 100}%` }}
      />
      {children}
    </div>
  );
}

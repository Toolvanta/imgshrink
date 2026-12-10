"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { HANDLES, clamp, clampRect, moveRect, resizeRect, type Handle, type Rect } from "../../../lib/resizecrop/geometry";

export type CropShape = "rect" | "circle" | "rounded";

const HANDLE_POS: Record<Handle, [number, number]> = {
  nw: [0, 0],
  n: [50, 0],
  ne: [100, 0],
  e: [100, 50],
  se: [100, 100],
  s: [50, 100],
  sw: [0, 100],
  w: [0, 50],
};
const HANDLE_NAME: Record<Handle, string> = {
  nw: "top-left corner",
  n: "top edge",
  ne: "top-right corner",
  e: "right edge",
  se: "bottom-right corner",
  s: "bottom edge",
  sw: "bottom-left corner",
  w: "left edge",
};

type Drag = { kind: "move" } | { kind: "handle"; handle: Handle };

/**
 * Image with a draggable, resizable crop box. Pointer (mouse and touch) and keyboard accessible:
 * arrows move the box 1 px (Shift: 10 px), Alt+arrows resize it, handles can be focused and nudged too.
 * Ctrl+wheel, pinch, or the zoom slider zoom in; scroll to pan.
 */
export function CropStage({
  url,
  imgW,
  imgH,
  rect,
  onChange,
  ratio,
  shape = "rect",
  radius = 0,
  grid = true,
}: {
  url: string;
  imgW: number;
  imgH: number;
  rect: Rect;
  onChange: (r: Rect) => void;
  ratio: number | null;
  shape?: CropShape;
  radius?: number;
  grid?: boolean;
}) {
  const bounds = { w: imgW, h: imgH };
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ d: Drag; start: Rect; x: number; y: number; scale: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const setZoomClamped = useCallback((z: number) => setZoom(clamp(Math.round(z * 100) / 100, 1, 8)), []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoomClamped(zoomRef.current * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoomClamped]);

  const begin = (e: RPointerEvent, d: Drag) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const stage = stageRef.current;
    if (!stage) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { d, start: rect, x: e.clientX, y: e.clientY, scale: stage.getBoundingClientRect().width / imgW };
  };
  const move = (e: RPointerEvent) => {
    const s = drag.current;
    if (!s) return;
    const dx = (e.clientX - s.x) / s.scale;
    const dy = (e.clientY - s.y) / s.scale;
    onChange(s.d.kind === "move" ? moveRect(s.start, dx, dy, bounds) : resizeRect(s.start, s.d.handle, dx, dy, bounds, ratio));
  };
  const end = () => {
    drag.current = null;
  };

  const onKey = (e: KeyboardEvent, handle?: Handle) => {
    const k = e.key;
    if (!k.startsWith("Arrow")) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const dx = k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0;
    const dy = k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0;
    if (handle) onChange(resizeRect(rect, handle, dx, dy, bounds, ratio));
    else if (e.altKey) onChange(resizeRect(rect, dx !== 0 ? "e" : "s", dx, dy, bounds, ratio));
    else onChange(moveRect(rect, dx, dy, bounds));
  };

  // Pinch to zoom with two touches on the viewport.
  const vpDown = (e: RPointerEvent) => {
    if (e.pointerType !== "touch") return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const vpMove = (e: RPointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.dist > 0) setZoomClamped(pinch.current.zoom * (dist / pinch.current.dist));
    }
  };
  const vpUp = (e: RPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const r = clampRect(rect, bounds);
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  const boxRadius =
    shape === "circle" ? undefined : shape === "rounded" && radius > 0 ? `${(radius / r.w) * 100}% / ${(radius / r.h) * 100}%` : undefined;

  return (
    <div>
      <div className="rc-zoombar">
        <label className="tk-field">
          <span className="tk-field-label">Zoom {Math.round(zoom * 100)}%</span>
          <input type="range" className="tk-range" min={1} max={8} step={0.1} value={zoom} onChange={(e) => setZoomClamped(Number(e.target.value))} />
        </label>
        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setZoomClamped(zoom - 0.5)} aria-label="Zoom out">
          −
        </button>
        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setZoomClamped(zoom + 0.5)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setZoom(1)}>
          Fit
        </button>
      </div>
      <div ref={viewportRef} className="rc-viewport rc-checker" onPointerDown={vpDown} onPointerMove={vpMove} onPointerUp={vpUp} onPointerCancel={vpUp}>
        <div
          ref={stageRef}
          className="rc-stage"
          style={{ aspectRatio: `${imgW} / ${imgH}`, width: `calc(min(100%, 72vh * ${imgW / imgH}) * ${zoom})` }}
        >
          <img src={url} alt="Image to crop" draggable={false} />
          <div
            className={shape === "circle" ? "rc-cropbox is-circle" : "rc-cropbox"}
            style={{ left: pct(r.x, imgW), top: pct(r.y, imgH), width: pct(r.w, imgW), height: pct(r.h, imgH), borderRadius: boxRadius }}
            tabIndex={0}
            role="group"
            aria-label={`Crop box, ${r.w} by ${r.h} pixels at ${r.x}, ${r.y}. Arrow keys move it, Alt plus arrows resize it, Shift moves 10 pixels.`}
            onPointerDown={(e) => begin(e, { kind: "move" })}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onKeyDown={(e) => onKey(e)}
          >
            {grid && <span className="rc-grid" aria-hidden="true" />}
            {HANDLES.map((h) => (
              <button
                key={h}
                type="button"
                className="rc-handle"
                data-h={h}
                aria-label={`Resize ${HANDLE_NAME[h]}`}
                style={{ left: `${HANDLE_POS[h][0]}%`, top: `${HANDLE_POS[h][1]}%` }}
                onPointerDown={(e) => begin(e, { kind: "handle", handle: h })}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  onKey(e, h);
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

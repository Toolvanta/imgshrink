"use client";

import "../../resizecrop/resizecrop.css";
import { useId, useState, type ReactNode } from "react";
import { downloadBlob, formatBytes } from "#shared/core";
import { Slider } from "#shared/ui";
import type { OutputType } from "../../../lib/resizecrop/browser";
import { useObjectUrl } from "./hooks";

const FORMAT_LABEL: Record<OutputType, string> = { "image/jpeg": "JPG", "image/png": "PNG", "image/webp": "WebP" };

export type FormatChoice = "same" | OutputType;

/** Row of toggle buttons (single choice). */
export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="tk-field">
      <span id={id} className="tk-field-label">
        {label}
      </span>
      <div className="rc-seg">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Note({ tone = "info", children }: { tone?: "info" | "warn" | "ok"; children: ReactNode }) {
  return (
    <p className={tone === "warn" ? "rc-note is-warn" : tone === "ok" ? "rc-note is-ok" : "rc-note"} role={tone === "warn" ? "alert" : "status"}>
      {children}
    </p>
  );
}

/** Output format + quality controls shared by the tools. */
export function FormatControls({
  format,
  quality,
  onFormat,
  onQuality,
  allowSame = true,
}: {
  format: FormatChoice;
  quality: number;
  onFormat: (f: FormatChoice) => void;
  onQuality: (q: number) => void;
  allowSame?: boolean;
}) {
  const id = useId();
  return (
    <>
      <label htmlFor={id} className="tk-field">
        <span className="tk-field-label">Output format</span>
        <span className="tk-field-control">
          <select id={id} value={format} onChange={(e) => onFormat(e.target.value as FormatChoice)}>
            {allowSame && <option value="same">Same as original</option>}
            <option value="image/jpeg">{FORMAT_LABEL["image/jpeg"]}</option>
            <option value="image/png">{FORMAT_LABEL["image/png"]}</option>
            <option value="image/webp">{FORMAT_LABEL["image/webp"]}</option>
          </select>
        </span>
      </label>
      {format !== "image/png" && <Slider label="Quality" value={Math.round(quality * 100)} min={40} max={100} unit="%" onChange={(v) => onQuality(v / 100)} />}
    </>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  swatches = ["#ffffff", "#000000", "#f2f2f2"],
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  swatches?: string[];
}) {
  const id = useId();
  return (
    <div className="tk-field">
      <label htmlFor={id} className="tk-field-label">
        {label}
      </label>
      <div className="rc-colorrow">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        {swatches.map((c) => (
          <button key={c} type="button" className="rc-swatch" style={{ background: c }} aria-label={`Use ${c}`} aria-pressed={value.toLowerCase() === c} onClick={() => onChange(c)} />
        ))}
      </div>
    </div>
  );
}

/** Number input that keeps its own text while typing and commits valid numbers. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  hint,
  disabled,
}: {
  label: string;
  value: number | "";
  onChange: (v: number | "") => void;
  min?: number;
  max?: number;
  step?: number | "any";
  unit?: ReactNode;
  hint?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="tk-field">
      <span className="tk-field-label">{label}</span>
      <span className={unit ? "tk-field-control has-unit" : "tk-field-control"}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        />
        {unit && <span className="tk-field-unit">{unit}</span>}
      </span>
      {hint && <span className="tk-field-hint">{hint}</span>}
    </label>
  );
}

/** Preview of one result with download and copy actions. */
export function ResultActions({ blob, name, extra }: { blob: Blob; name: string; extra?: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const copy = async () => {
    try {
      const { copyImageToClipboard } = await import("../../../lib/resizecrop/browser");
      await copyImageToClipboard(blob);
      setMsg("Copied to clipboard.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not copy.");
    }
  };
  return (
    <div className="rc-actions">
      <button type="button" className="tk-btn tk-btn-dark" onClick={() => downloadBlob(blob, name)}>
        Download {name} ({formatBytes(blob.size)})
      </button>
      <button type="button" className="tk-btn tk-btn-ghost" onClick={copy}>
        Copy image
      </button>
      {extra}
      <span role="status" aria-live="polite" className="tk-muted">
        {msg}
      </span>
    </div>
  );
}

/** Number box that edits freely and commits on Enter or when it loses focus; shows the committed value otherwise. */
export function CommitNumber({
  label,
  value,
  onCommit,
  min,
  max,
  unit,
  hint,
  allowBlank = false,
  placeholder,
}: {
  label: string;
  value: number | "";
  onCommit: (v: number | "") => void;
  min?: number;
  max?: number;
  unit?: ReactNode;
  hint?: string;
  allowBlank?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const t = draft.trim();
    setDraft(null);
    if (t === "") {
      if (allowBlank) onCommit("");
      return;
    }
    const n = Number(t);
    if (Number.isFinite(n)) onCommit(n);
  };
  return (
    <label htmlFor={id} className="tk-field">
      <span className="tk-field-label">{label}</span>
      <span className={unit ? "tk-field-control has-unit" : "tk-field-control"}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="any"
          placeholder={placeholder}
          value={draft ?? value}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
          }}
        />
        {unit && <span className="tk-field-unit">{unit}</span>}
      </span>
      {hint && <span className="tk-field-hint">{hint}</span>}
    </label>
  );
}

/** Thumbnail button for a file in a batch. */
export function Thumb({ file, active, onClick, label }: { file: Blob; active: boolean; onClick: () => void; label: string }) {
  const url = useObjectUrl(file);
  return (
    <button type="button" aria-pressed={active} aria-label={label} onClick={onClick}>
      {url && <img src={url} alt="" />}
    </button>
  );
}

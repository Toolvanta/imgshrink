export type RenameOptions = {
  /** Tokens: {name} original name, {n} number, {n:3} zero-padded number, {date} YYYY-MM-DD. */
  pattern: string;
  start: number;
  lowercase: boolean;
  /** Replace spaces with this text ("-", "_"), or null to keep spaces. */
  spaces: string | null;
  /** Used for {date}; pass a fixed date in tests. */
  date?: Date;
};

const ILLEGAL = /[\\/:*?"<>|\u0000-\u001f]/g; // not allowed in Windows/macOS file names

function split(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? { base: name.slice(0, dot), ext: name.slice(dot) } : { base: name, ext: "" };
}

/** New names for the files, in order. The original extension is always kept. */
export function renameAll(names: string[], o: RenameOptions): string[] {
  const d = o.date ?? new Date();
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return names.map((name, i) => {
    const { base, ext } = split(name);
    let out = o.pattern
      .replace(/\{n(?::(\d+))?\}/g, (_, pad?: string) => String(o.start + i).padStart(Number(pad ?? 0), "0"))
      .replaceAll("{name}", base)
      .replaceAll("{date}", date);
    if (o.lowercase) out = out.toLowerCase();
    if (o.spaces !== null) out = out.replace(/\s+/g, o.spaces);
    out = out.replace(ILLEGAL, "_").trim() || "file";
    return out + (o.lowercase ? ext.toLowerCase() : ext);
  });
}

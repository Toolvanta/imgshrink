export type CaseMode = "keep" | "lower" | "upper" | "title";
export type SortMode =
  | "upload"
  | "name-asc"
  | "name-desc"
  | "date-asc"
  | "date-desc"
  | "exif-asc"
  | "exif-desc"
  | "size-asc"
  | "size-desc";

export interface RenameProOptions {
  pattern: string;
  start: number;
  padWidth: number;
  find: string;
  replace: string;
  useRegex: boolean;
  caseMode: CaseMode;
  spaceChar: string | null;
}

export interface RenameItemInput {
  name: string;
  lastModified: number;
  size: number;
  exifDate?: Date | null;
}

function splitName(filename: string): { stem: string; ext: string } {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return { stem: filename, ext: "" };
  return { stem: filename.slice(0, dot), ext: filename.slice(dot).toLowerCase() };
}

function toTitleCase(input: string): string {
  return input.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
}

function formatYmd(d: Date): { date: string; year: string; month: string } {
  const year = String(d.getFullYear());
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return { date: `${year}-${month}-${day}`, year, month };
}

export function sortRenameIndices<T extends RenameItemInput>(items: T[], mode: SortMode): number[] {
  const indices = items.map((_, i) => i);
  if (mode === "upload") return indices;
  const timeOf = (item: T) => (item.exifDate ? item.exifDate.getTime() : item.lastModified);

  return indices.sort((ia, ib) => {
    const a = items[ia];
    const b = items[ib];
    if (mode === "name-asc") return a.name.localeCompare(b.name);
    if (mode === "name-desc") return b.name.localeCompare(a.name);
    if (mode === "date-asc") return a.lastModified - b.lastModified;
    if (mode === "date-desc") return b.lastModified - a.lastModified;
    if (mode === "exif-asc") return timeOf(a) - timeOf(b);
    if (mode === "exif-desc") return timeOf(b) - timeOf(a);
    if (mode === "size-asc") return a.size - b.size;
    return b.size - a.size;
  });
}

export function previewRenameBatch(
  items: RenameItemInput[],
  opts: RenameProOptions,
): { outputs: string[]; conflicts: string[]; regexError: string | null } {
  let compiledRegex: RegExp | null = null;
  let regexError: string | null = null;
  if (opts.find && opts.useRegex) {
    try {
      compiledRegex = new RegExp(opts.find, "g");
    } catch (err) {
      regexError = err instanceof Error ? err.message : "Invalid regex pattern";
    }
  }

  const seen = new Map<string, number>();
  const conflicts: string[] = [];

  const outputs = items.map((item, i) => {
    const { stem: rawStem, ext } = splitName(item.name);
    let baseStem = rawStem;
    if (opts.find) {
      baseStem = opts.useRegex && compiledRegex
        ? baseStem.replace(compiledRegex, opts.replace)
        : baseStem.split(opts.find).join(opts.replace);
    }

    const seqNum = Math.max(0, Math.round(opts.start)) + i;
    const padded = String(seqNum).padStart(Math.max(1, Math.min(6, opts.padWidth)), "0");
    const dt = formatYmd(item.exifDate ?? new Date(item.lastModified));

    let outStem = (opts.pattern || "{name}")
      .replaceAll("{name}", baseStem)
      .replaceAll("{n}", padded)
      .replaceAll("{date}", dt.date)
      .replaceAll("{year}", dt.year)
      .replaceAll("{month}", dt.month);

    if (opts.spaceChar !== null) {
      outStem = outStem.replace(/\s+/g, opts.spaceChar);
    }
    if (opts.caseMode === "lower") outStem = outStem.toLowerCase();
    else if (opts.caseMode === "upper") outStem = outStem.toUpperCase();
    else if (opts.caseMode === "title") outStem = toTitleCase(outStem);

    // Strip characters illegal in Windows/macOS/Linux filenames
    outStem = outStem.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || `file-${padded}`;
    const full = `${outStem}${ext}`;
    const key = full.toLowerCase();
    const prevCount = seen.get(key) ?? 0;
    if (prevCount === 1) conflicts.push(full);
    seen.set(key, prevCount + 1);
    return full;
  });

  return { outputs, conflicts, regexError };
}

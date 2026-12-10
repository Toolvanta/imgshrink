// Minimal PDF writer: one full-page JPEG per page at an exact physical size. No DOM, no dependencies.

import { mmToPt, type Size } from "./geometry.ts";

export type PdfPage = { jpeg: Uint8Array; pxW: number; pxH: number; sizeMm: Size };

const enc = new TextEncoder();
const num = (n: number) => String(Math.round(n * 1000) / 1000);

/** Builds a PDF whose pages are exactly the given mm size, each showing its JPEG edge to edge. */
export function buildPdf(pages: PdfPage[], title = "Photo sheet"): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Uint8Array | string) => {
    const bytes = typeof b === "string" ? enc.encode(b) : b;
    chunks.push(bytes);
    length += bytes.length;
  };
  const beginObject = (id: number) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
  };

  // Object layout: 1 catalog, 2 pages, 3 info, then per page: page, content, image.
  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  beginObject(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  beginObject(2);
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ");
  push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`);
  beginObject(3);
  push(`<< /Title (${title.replace(/[()\\]/g, "")}) /Producer (Resize & Crop) >>\nendobj\n`);

  pages.forEach((p, i) => {
    const pageId = 4 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const wPt = mmToPt(p.sizeMm.w);
    const hPt = mmToPt(p.sizeMm.h);
    beginObject(pageId);
    push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(wPt)} ${num(hPt)}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    const content = `q ${num(wPt)} 0 0 ${num(hPt)} 0 0 cm /Im0 Do Q\n`;
    beginObject(contentId);
    push(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
    beginObject(imageId);
    push(
      `<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
    );
    push(p.jpeg);
    push("\nendstream\nendobj\n");
  });

  const objectCount = 3 + pages.length * 3;
  const xrefAt = length;
  let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= objectCount; id++) xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

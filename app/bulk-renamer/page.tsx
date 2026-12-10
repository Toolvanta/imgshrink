import Link from "next/link";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { BulkRenamer } from "./BulkRenamer";

const SLUG = "bulk-renamer";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        { title: "Add files or photos", text: "Drop photos or any batch of files. Everything stays in browser memory." },
        { title: "Sort and clean names", text: "Sort by added order, file name, modified time or EXIF capture date, then apply find-and-replace or letter case rules." },
        { title: "Preview for conflicts", text: "Inspect old vs new names side by side and spot duplicate collisions before exporting." },
        { title: "Download as ZIP", text: "Generate one clean ZIP containing copies under all your standardized filenames." },
      ]}
      about={
        <>
          <h2>Clean hundreds of messy filenames at once</h2>
          <p>
            Camera roll exports named <code>IMG_8492.JPG</code>, mixed uppercase extensions, and spaces break URLs and make
            shared folders hard to browse. Bulk Renamer lets you test a naming template across an entire batch, sort JPEG
            photos chronologically by embedded EXIF <code>DateTimeOriginal</code> tags when present, run find-and-replace
            cleanups, and verify zero filename collisions before packaging a single ZIP archive.
          </p>
          <h3>Supported tokens and safe deduplication</h3>
          <p>
            Combine tokens such as <code>&#123;name&#125;</code> for the original stem, <code>&#123;n&#125;</code> or{" "}
            <code>&#123;n:3&#125;</code> for zero-padded counters starting at any index, and{" "}
            <code>&#123;date&#125;</code> for YYYY-MM-DD timestamps pulled from EXIF or file modified time. Live conflict
            detection highlights any duplicate outputs before suffixing guarantees unique paths inside the ZIP.
          </p>
          <h3>Pair with resizing or compression</h3>
          <p>
            When preparing an e-commerce catalog or archive folder, you can first remove duplicates with{" "}
            <Link href="/duplicate-image-finder/">Duplicate Image Finder</Link> or compress web assets with{" "}
            <Link href="/image-compressor/">Image Compressor</Link>, then standardize names here.
          </p>
        </>
      }
      faqs={[
        {
          q: "Does Bulk Renamer modify files on my hard drive?",
          a: "No. Browsers intentionally cannot rename local files in place, so you get a ZIP containing safely copied files with your updated names.",
        },
        {
          q: "How does sorting by EXIF date taken work?",
          a: "When you choose EXIF date taken, the tool parses JPEG APP1 EXIF DateTimeOriginal tags in browser memory and falls back to file modified date for other formats.",
        },
        {
          q: "What happens if two files produce the same new name?",
          a: "Live conflict indicators warn you immediately, and export appends (2), (3) automatically so no file overwrites another in the ZIP.",
        },
        {
          q: "Are my files uploaded anywhere?",
          a: "No. Token parsing, EXIF date reading and ZIP creation run strictly on your device.",
        },
      ]}
    >
      <BulkRenamer />
    </ToolPage>
  );
}

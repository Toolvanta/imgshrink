import Link from "next/link";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { DuplicateFinder } from "./DuplicateFinder";

const SLUG = "duplicate-image-finder";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        { title: "Drop photos or choose a folder", text: "Pick images individually or select a whole local directory at once." },
        { title: "Tune similarity threshold", text: "Adjust the Hamming distance slider from exact look-alikes up to looser cropped or re-saved matches." },
        { title: "Auto-select keepers", text: "Keep the largest, highest-resolution copy or newest capture inside every duplicate group automatically." },
        { title: "Export clean unique ZIP", text: "Review matched groups side by side and download all non-duplicate keepers in one ZIP." },
      ]}
      about={
        <>
          <h2>Find look-alike photos even after resizing or re-saving</h2>
          <p>
            Exact byte hashing (MD5/SHA-256) fails whenever a messaging app recompresses a picture or strips metadata.
            Duplicate Image Finder computes 64-bit difference hashes (dHash) over luminance gradients for every image,
            grouping photos whose visual structure matches even at different resolutions or quality settings.
          </p>
          <h3>Built for large photo batches in browser Workers</h3>
          <p>
            Scanning hundreds or 1,000+ photos runs off the main UI thread via OffscreenCanvas and background Worker queues
            where supported so scrolling and threshold adjustments stay responsive. You can pick exact visual similarity
            distances from 0 (near-identical) to 15 (loose visual matches) and toggle keepers per group before downloading a
            single clean ZIP containing only unique keepers.
          </p>
          <h3>Next step after deduplicating</h3>
          <p>
            Once duplicates are cleared, standardize clean filenames using{" "}
            <Link href="/bulk-renamer/">Bulk Renamer</Link> or optimize web weight using{" "}
            <Link href="/image-compressor/">Image Compressor</Link>.
          </p>
        </>
      }
      faqs={[
        {
          q: "Does it catch resized, WhatsApp-compressed or re-saved copies?",
          a: "Yes. Difference hashing compares relative brightness transitions rather than raw file bytes, so resized and re-compressed versions group cleanly.",
        },
        {
          q: "Will this tool delete photos from my computer or phone?",
          a: "No. Browsers cannot delete local disk files. It shows every duplicate group with sizes and lets you download a clean ZIP of the selected keepers.",
        },
        {
          q: "How many images can it scan at once?",
          a: "Because thumbnails are decoded sequentially through a lightweight queue and resized immediately to tiny 9x8 hash buffers, folders of 1,000+ images scan cleanly in modern desktop browsers.",
        },
        {
          q: "Are my private photos sent to any cloud service?",
          a: "No. Visual hashing, grouping and ZIP packaging stay completely inside your browser tab.",
        },
      ]}
    >
      <DuplicateFinder />
    </ToolPage>
  );
}

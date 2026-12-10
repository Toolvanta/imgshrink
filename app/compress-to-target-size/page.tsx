import Link from "next/link";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { BLOG_POSTS } from "../../content/blog-meta";
import { site } from "../../site.config";
import { TargetSize } from "./TargetSize";

const SLUG = "compress-to-target-size";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      relatedPosts={[BLOG_POSTS[0]]}
      steps={[
        { title: "Drop your images", text: "Add portrait photos, ID scans or documents that must satisfy a strict KB upload cap." },
        { title: "Choose a limit or range", text: "Click a quick portal preset (20 KB, 50 KB, 100 KB, 200 KB, 1 MB), type any KB size, or enter a min-max KB range." },
        { title: "Tune signature or photo mode", text: "Switch to high-contrast grayscale Signature mode for black-ink scans or keep colour JPG/WebP for portraits." },
        { title: "Download under target", text: "Each file lands strictly at or below your limit with the exact final KB and quality printed beside it." },
      ]}
      about={
        <>
          <h2>Hit exact portal limits on the first try</h2>
          <p>
            Examination boards, scholarship forms, visa websites and HR systems often reject photos over 20 KB, 50 KB or
            100 KB while also rejecting photos under a minimum floor like 10 KB or 15 KB. Guessing quality sliders by trial
            and error takes minutes per file and frequently ruins facial detail. This tool uses binary quality search paired
            with stepped dimension scaling to land cleanly inside your target bytes.
          </p>
          <h3>Pixel size vs quality tradeoffs</h3>
          <p>
            Compressing a massive 4000 px phone photo down to 30 KB cannot produce sharp results at full resolution because
            every 8x8 JPEG block carries overhead. Our solver holds acceptable visual quality (around 40% minimum at first)
            and gently steps width and height down only if quality alone cannot fit under the limit. When your pixel area is
            already small or your target is unrealistically tight (for example forcing a large transparent PNG into 5 KB),
            the tool tells you immediately why and recommends what pixel dimensions fit cleanly.
          </p>
          <h3>Dedicated Signature mode and Exam presets</h3>
          <p>
            Handwritten signatures scanned on a phone camera often fail 20 KB limits because warm paper shadows waste bytes.
            Enabling Signature mode converts input into crisp, high-contrast black ink on clean white paper so strokes stay
            razor-sharp under 15 KB. For combined photo + dimension + portal rules, also check{" "}
            <Link href="/photo-kb-size-for-forms/">Exam &amp; Form Photo KB Resizer</Link> and{" "}
            <Link href="/passport-and-id-photo-maker/">Passport &amp; ID Photo Maker</Link>.
          </p>
        </>
      }
      faqs={[
        {
          q: "How does it reach an exact KB limit?",
          a: "The tool runs a fast binary search over encoding quality first, and only steps pixel dimensions down in small increments if quality alone cannot go under the target.",
        },
        {
          q: "Can it enforce both a minimum and maximum size (e.g. 20 KB to 50 KB)?",
          a: "Yes. Enable Range mode to specify a minimum floor and maximum ceiling so the portal accepts your photo without rejecting it as too small.",
        },
        {
          q: "Why does it warn when a target is impossible?",
          a: "Every image format has a minimum header and pixel byte floor. If even heavily compressed pixels exceed your target at the locked size, shrinking dimensions slightly resolves it.",
        },
        {
          q: "Are my ID photos and signatures kept private?",
          a: "Yes. Every calculation, resize and compression loop runs locally inside your browser; your documents never leave your device.",
        },
      ]}
    >
      <TargetSize />
    </ToolPage>
  );
}

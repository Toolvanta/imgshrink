import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { AvifConverterTool } from "./Tool";

const SLUG = "avif-converter";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop .avif images or source assets",
          text: "Add next-gen `.avif` downloads that failed to open in desktop editors, or batch convert JPG/PNG files.",
        },
        {
          title: "Pick JPG, PNG, WebP, or AVIF output",
          text: "The Output format menu exposes AVIF encoding whenever your browser supports native canvas AVIF export.",
        },
        {
          title: "Save locally with zero uploads",
          text: "Download converted copies one by one or bundle into a ZIP archive.",
        },
      ]}
      faqs={[
        {
          q: "Can every browser encode AVIF images natively?",
          a: "Nearly every modern browser decodes AVIF cleanly, while native canvas AVIF encoding depends on your browser engine (modern Chrome and Firefox support it cleanly; WebP and JPG always remain available).",
        },
        {
          q: "Are transparent AVIF graphics preserved when exported as PNG or WebP?",
          a: "Yes. Alpha channels survive intact in both PNG and WebP output.",
        },
      ]}
      about={
        <p>
          AVIF Converter uses your browser&apos;s native AVIF codec to turn modern `.avif` assets into universally
          readable JPG, PNG, and WebP files cleanly offline, and detects live AVIF export support automatically.
        </p>
      }
    >
      <AvifConverterTool />
    </ToolPage>
  );
}

import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { TrimPngTool } from "./Tool";

const SLUG = "trim-transparent-png";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop PNG logos, icons, or product cutouts",
          text: "Add transparent PNG/WebP graphics or white-margin scans directly in bulk.",
        },
        {
          title: "Choose edge tolerance and even breathing margin",
          text: "Keep 0 px for a pixel-tight trim or add 8 to 24 px of even transparent margin around every icon.",
        },
        {
          title: "Download cropped PNG assets or ZIP",
          text: "Save aligned assets with wasted transparent borders stripped cleanly.",
        },
      ]}
      faqs={[
        {
          q: "Why trim empty transparent space around PNG logos?",
          a: "Removing invisible canvas padding ensures consistent CSS alignment in headers, buttons, and Figma artboards while reducing file size.",
        },
        {
          q: "Does trimming support white backgrounds too?",
          a: "Yes. Switch Edge detection mode to Trim white / near-white paper edges for flat white scans and signatures.",
        },
      ]}
      about={
        <p>
          Transparent PNG Trimmer scans every pixel column and row in JavaScript to compute the tight bounding box of
          non-transparent pixels cleanly, re-centering each asset with optional uniform padding.
        </p>
      }
    >
      <TrimPngTool />
    </ToolPage>
  );
}

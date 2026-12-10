import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { AddBackgroundPngTool } from "./Tool";

const SLUG = "add-background-to-png";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop transparent PNG, WebP, or ICO assets",
          text: "Load cutouts, logos, signatures, or product stickers cleanly from your computer.",
        },
        {
          title: "Pick a solid fill, gradient, or backdrop photo",
          text: "Tune gradient angle, color stops, or inset margin around your foreground cutout.",
        },
        {
          title: "Export flat JPG or PNG assets",
          text: "Download marketplace-ready images in one click or as a ZIP batch.",
        },
      ]}
      faqs={[
        {
          q: "Can I put a gradient behind a transparent PNG logo?",
          a: "Yes. Set Backdrop type to Two-color linear gradient, pick your start and end brand hex colors, and adjust Gradient angle.",
        },
        {
          q: "Does this remove a solid background too?",
          a: "If your PNG is not yet transparent, run it through Make Color Transparent first, then fill any background color or gradient here.",
        },
      ]}
      about={
        <p>
          Add Background to PNG composites transparent cutouts onto crisp brand colors, directional linear gradients, or
          custom studio scenes inside HTML5 Canvas without external servers.
        </p>
      }
    >
      <AddBackgroundPngTool />
    </ToolPage>
  );
}

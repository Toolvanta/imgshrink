import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { MakeSquareTool } from "./Tool";

const SLUG = "make-image-square";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop portrait or wide landscape photos",
          text: "Add images from camera rolls, folders, or product catalogs cleanly in batch.",
        },
        {
          title: "Choose blurred bars, solid fill, or transparent PNG",
          text: "Pick 1080 x 1080 or full original resolution without slicing off edges or heads.",
        },
        {
          title: "Download ready square images",
          text: "Save individual square files or grab the full set inside one ZIP archive.",
        },
      ]}
      faqs={[
        {
          q: "Does Make Image Square crop any part of my picture?",
          a: "No. It scales cleanly inside a 1:1 square and fills only the extra top/bottom or side space using a soft blurred copy, solid color, or transparent PNG bars.",
        },
        {
          q: "Which padding mode is best for Shopify or Instagram products?",
          a: "Solid white (#ffffff) is best for product marketplaces, while Blurred background photo looks great on Instagram square galleries.",
        },
      ]}
      about={
        <p>
          Make Image Square converts vertical and horizontal photos into exact 1:1 canvases without cropping important
          edges, using high-quality canvas scaling with blurred backdrop fills, solid colors, or alpha padding.
        </p>
      }
    >
      <MakeSquareTool />
    </ToolPage>
  );
}

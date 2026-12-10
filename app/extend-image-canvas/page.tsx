import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { ExtendCanvasTool } from "./Tool";

const SLUG = "extend-image-canvas";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop images that need extra breathing room",
          text: "Load thumbnails, banners, or vertical photos locally in single or batch mode.",
        },
        {
          title: "Enter pixel extensions per side",
          text: "Add space independently on Top, Right, Bottom, or Left, or click Pad to 16:9 wide to fit video banners.",
        },
        {
          title: "Choose fill style and export",
          text: "Fill extended margins with a solid hex tint, soft blurred photo bleed, or transparent PNG space.",
        },
      ]}
      faqs={[
        {
          q: "Can I add space only at the top or bottom for header captions?",
          a: "Yes. Set Left and Right to 0 and add 120 to 300 pixels to Top or Bottom independently without cropping the image.",
        },
        {
          q: "Does extending canvas distort image pixels?",
          a: "Never. Your original pixels are copied 1:1 untouched inside the expanded canvas.",
        },
      ]}
      about={
        <p>
          Extend Image Canvas expands canvas boundaries asymmetrically around existing pixels so you can turn portrait
          frames into 16:9 widescreens or add clean caption margins in batch locally.
        </p>
      }
    >
      <ExtendCanvasTool />
    </ToolPage>
  );
}

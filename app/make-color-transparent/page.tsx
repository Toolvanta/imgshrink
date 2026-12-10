import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { ColorTransparentTool } from "./Tool";

const SLUG = "make-color-transparent";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Open your logo, stamp, or solid-backdrop image",
          text: "Drop any PNG, JPG, WebP, or BMP; the top-left corner color is sampled automatically to start.",
        },
        {
          title: "Click any pixel to target that shade",
          text: "Adjust Color tolerance and Edge feathering live over the checkerboard background until fringes disappear.",
        },
        {
          title: "Download a crisp transparent PNG or WebP",
          text: "Export lossless PNG for logos or lightweight transparent WebP for the web.",
        },
      ]}
      faqs={[
        {
          q: "What should I adjust if there is still a thin halo around my logo?",
          a: "Nudge Color tolerance up 4% to 8% and raise Edge feathering to around 15% so anti-aliased edge pixels blend smoothly into transparency.",
        },
        {
          q: "Does this replace complex scenic photo backgrounds?",
          a: "This eyedropper erases solid or nearly solid backgrounds (white paper, green screens, flat backdrops) instantly without downloading large AI segmentation weights.",
        },
      ]}
      about={
        <p>
          Make Color Transparent computes Euclidean RGB distance with smooth edge feathering on every pixel in the
          browser, giving instant transparent cutouts for stamps, scanned signatures, logos, and green-screen assets.
        </p>
      }
    >
      <ColorTransparentTool />
    </ToolPage>
  );
}

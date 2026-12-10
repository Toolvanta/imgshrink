import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { PhotoGridTool } from "./Tool";

const SLUG = "photo-grid-overlay";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Open a photograph or design screenshot",
          text: "Drop photos locally to inspect framing balance and symmetry without altering the original file.",
        },
        {
          title: "Switch between composition grids",
          text: "Compare Rule of Thirds, Golden Ratio Phi, Golden Triangles, or Center Crosshair lines and customize color.",
        },
        {
          title: "Export an annotated critique image",
          text: "Save a high-resolution guide image for photography classes, design reviews, or cropping checks.",
        },
      ]}
      faqs={[
        {
          q: "What is the difference between Rule of Thirds and the Golden Ratio Phi grid?",
          a: "Rule of Thirds divides width and height into equal 33.3% thirds, while the Golden Ratio Phi grid places inner lines slightly closer to the center at 38.2% and 61.8%.",
        },
        {
          q: "Are lines permanently burned into my exported image?",
          a: "Your original file is untouched on disk; only the newly exported copy includes the chosen grid overlay.",
        },
      ]}
      about={
        <p>
          Photo Composition Grid Overlay renders vector-crisp alignment guides (Rule of Thirds, Phi Grid, Golden
          Triangles, Diagonals, and 4x4 alignment grids) onto photos locally for composition checking and critiques.
        </p>
      }
    >
      <PhotoGridTool />
    </ToolPage>
  );
}

import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { WatermarkTool } from "./Tool";

const SLUG = "watermark-studio";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop one image or a batch",
          text: "Add product photos, proofs, or portfolio shots in JPG, PNG, WebP, HEIC, BMP, or TIFF.",
        },
        {
          title: "Choose corner stamp or diagonal repeat",
          text: "Enter copyright text, toggle Urdu/Arabic RTL direction if needed, or upload a transparent PNG logo.",
        },
        {
          title: "Export locally or download as a ZIP",
          text: "Pick JPG, PNG, or WebP and save watermarked copies with zero server upload.",
        },
      ]}
      faqs={[
        {
          q: "Can I tile a watermark diagonally across the entire photo?",
          a: "Yes. Set Placement to Tiled diagonal repeat and adjust Tile angle, Tile spacing, and Opacity to protect proofs against casual cropping.",
        },
        {
          q: "Can I watermark photos with a transparent PNG logo instead of text?",
          a: "Yes. Clear the text field and choose any transparent PNG, WebP, or SVG logo file under Optional PNG/SVG logo overlay.",
        },
        {
          q: "Are my images uploaded to apply the watermark?",
          a: "No. Canvas compositing runs locally in your browser memory; nothing leaves your device.",
        },
      ]}
      about={
        <p>
          Watermark Studio composites crisp corner marks, translucent badges, PNG brand logos, or tiled proof grids
          onto batches of photos right inside the browser. Toggling Contrast badge adds a dark backing plate so white
          text stays readable over bright highlights.
        </p>
      }
    >
      <WatermarkTool />
    </ToolPage>
  );
}

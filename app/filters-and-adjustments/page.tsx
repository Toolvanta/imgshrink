import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { FiltersTool } from "./Tool";

const SLUG = "filters-and-adjustments";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop one or more photos",
          text: "Open JPG, PNG, WebP, HEIC, BMP, or TIFF photos in live preview mode.",
        },
        {
          title: "Dial in presets or sliders",
          text: "Start with a curated look like Warm Sun or Crisp Mono, then fine-tune brightness, contrast, saturation, warmth, sharpen, and blur.",
        },
        {
          title: "Compare before and after, then export",
          text: "Use the split comparison view to check highlights, then export every photo locally.",
        },
      ]}
      faqs={[
        {
          q: "Can I apply the exact same color grade across multiple event photos?",
          a: "Yes. Drop up to 40 images together, preview your grade on one sample, and export the full batch as individual files or a single ZIP archive.",
        },
        {
          q: "Does sharpening hurt fine hair or edges?",
          a: "The built-in unsharp mask targets edge contrast moderately between 10 and 35 without boosting harsh color banding.",
        },
        {
          q: "How do I undo all adjustments quickly?",
          a: "Click Original under Quick looks at any time to reset every slider back to zero.",
        },
      ]}
      about={
        <p>
          Filters &amp; Adjustments runs pure-TypeScript pixel tonal curves, luminance-preserving saturation, warm/cool
          white balance shifts, unsharp masking, and separable soft blur inside your browser with full-resolution batch
          output.
        </p>
      }
    >
      <FiltersTool />
    </ToolPage>
  );
}

import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { GrainVignetteTool } from "./Tool";

const SLUG = "grain-and-vignette";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop digital photos or flat gradients",
          text: "Load clean smartphone shots, renders, or darkroom portraits locally.",
        },
        {
          title: "Blend tactile grain and edge darkening",
          text: "Tune Grain amount, Grain size, and Vignette darkening to focus attention toward your subject center.",
        },
        {
          title: "Check before/after and export",
          text: "Inspect edge falloff with the comparison slider and save individual files or a batch ZIP.",
        },
      ]}
      faqs={[
        {
          q: "Why does adding subtle grain help digital gradients look cleaner?",
          a: "A 10% to 20% 1px monochromatic grain dithers smooth sky or studio backdrop gradients so JPEG compression banding disappears.",
        },
        {
          q: "What is the difference between Circular and Wide vignette?",
          a: "Circular lens vignette mimics vintage camera lenses; Wide edge frame fade darkens borders more evenly on square and portrait crops.",
        },
      ]}
      about={
        <p>
          Grain &amp; Vignette pairs deterministic monochromatic film noise with quadratic radial or rectangular corner
          falloff, rendering cleanly inside the browser at full native image resolution.
        </p>
      }
    >
      <GrainVignetteTool />
    </ToolPage>
  );
}

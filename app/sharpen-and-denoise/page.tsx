import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { SharpenDenoiseTool } from "./Tool";

const SLUG = "sharpen-and-denoise";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Add slightly soft or noisy photos",
          text: "Drop low-light smartphone shots, slightly out-of-focus scans, or portraits cleanly in batch.",
        },
        {
          title: "Balance smoothing and unsharp masking",
          text: "Raise ISO denoise to calm speckled flat shadows first, then boost Edge sharpen strength cleanly.",
        },
        {
          title: "Inspect with the 2x split comparison slider",
          text: "Drag the before/after handle, zoom to 2x to check halos, and export full-resolution images locally.",
        },
      ]}
      faqs={[
        {
          q: "Why run denoise before sharpening instead of sharpening alone?",
          a: "Sharpening amplifies fine pixel differences, so applying an edge-preserving smooth pass first prevents sensor noise from turning into harsh speckles.",
        },
        {
          q: "Can this fix severe motion blur?",
          a: "Unsharp masking rescues mild focus softness and downscaling haze cleanly, while heavy camera shake blur cannot be reconstructed by sharpening kernels.",
        },
      ]}
      about={
        <p>
          Image Sharpener &amp; Denoiser pairs edge-aware flat-region noise smoothing with an unsharp mask filter
          written in pure TypeScript, letting you compare before and after at 2x magnification locally.
        </p>
      }
    >
      <SharpenDenoiseTool />
    </ToolPage>
  );
}

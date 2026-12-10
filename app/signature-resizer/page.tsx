import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { SignatureResizerTool } from "./Tool";

const SLUG = "signature-resizer";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Pick portal pixel size and KB ceiling",
          text: "Select common presets like 140 x 60 px or 300 x 120 px and set a max file size such as 20 KB.",
        },
        {
          title: "Drop a phone photo of your handwritten signature",
          text: "The tool trims blank paper edges automatically and turns grey shadow lighting into pure white behind dark crisp ink.",
        },
        {
          title: "Download JPG for forms or transparent PNG",
          text: "Save a portal-ready white-paper JPG or a transparent PNG signature stamp for PDF contracts.",
        },
      ]}
      faqs={[
        {
          q: "How do I remove grey shadows from a camera phone signature shot?",
          a: "Keep Whiten paper & sharpen ink switched on and drag Paper cleanup threshold between 165 and 205 until background noise vanishes while ink strokes remain dark.",
        },
        {
          q: "Can I make a transparent signature PNG to paste onto PDF contracts?",
          a: "Yes. Switch Output format to Transparent PNG (PDF/Doc overlay) and the white paper pixels become fully transparent.",
        },
      ]}
      about={
        <p>
          Signature Resizer cleans paper shadows with pure-TypeScript luminance thresholding, crops tight around ink
          strokes, scales smoothly to exact portal pixel rules (such as 140 x 60 px under 20 KB), and compresses strictly
          inside your KB limit on your own device.
        </p>
      }
    >
      <SignatureResizerTool />
    </ToolPage>
  );
}

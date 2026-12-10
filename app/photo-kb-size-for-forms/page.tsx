import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { FormPhotoKbTool } from "./Tool";

const SLUG = "photo-kb-size-for-forms";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Select your exam, visa, or job portal rule",
          text: "Choose a ready preset like 350 x 450 px (20 to 50 KB) or type exact pixel width, height, Min KB, and Max KB.",
        },
        {
          title: "Drop your portrait photo",
          text: "Your image is resized first so eyes stay crisp, then binary-searched cleanly inside your KB band.",
        },
        {
          title: "Check the KB result badge and download",
          text: "Verify pixels and final byte count locally, then download a portal-ready JPG.",
        },
      ]}
      faqs={[
        {
          q: "Why does resizing pixels first improve 20 KB to 50 KB form photos?",
          a: "At 350 x 450 pixels, a 35 KB JPEG still encodes at roughly 75% quality with clean eyes and hairline. Compressing a 4000 px phone file directly to 40 KB causes severe blocking.",
        },
        {
          q: "What if a form rejects images smaller than 20 KB?",
          a: "Set Min KB to 20 and Max KB to 50; the solver avoids overly low quality so plain white backgrounds still hit at least 20 KB cleanly.",
        },
      ]}
      about={
        <p>
          Exam &amp; Form Photo KB Resizer combines portal pixel sizing and min-to-max byte search in one click,
          keeping private application portraits entirely inside your browser.
        </p>
      }
    >
      <FormPhotoKbTool />
    </ToolPage>
  );
}

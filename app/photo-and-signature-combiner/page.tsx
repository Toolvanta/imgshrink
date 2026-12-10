import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { PhotoSignatureCombinerTool } from "./Tool";

const SLUG = "photo-and-signature-combiner";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Upload both portrait and signature images",
          text: "Drop your ID headshot in slot 1 and your handwritten signature scan in slot 2.",
        },
        {
          title: "Pick stacked or side-by-side layout and clean paper",
          text: "Add an optional Name / Date bar at the bottom and set a maximum KB target like 50 KB or 80 KB.",
        },
        {
          title: "Download one clean JPG sheet",
          text: "Export a portal-ready combined JPG generated purely inside your browser.",
        },
      ]}
      faqs={[
        {
          q: "When do forms require a single combined photo + signature image?",
          a: "Many scholarship portals, exam admit-card systems, and banking KYC uploads accept one combined portrait-plus-signature file instead of two separate uploads.",
        },
        {
          q: "Can I clean a shadowy signature photo inside the combiner?",
          a: "Yes. Leave Whiten paper background on signature enabled so the bottom or right signature panel looks bright white.",
        },
      ]}
      about={
        <p>
          Photo &amp; Signature Combiner joins an applicant headshot and handwritten signature into one aligned JPG canvas,
          with optional paper cleanup, identity footer text, and exact KB binary search running locally on your device.
        </p>
      }
    >
      <PhotoSignatureCombinerTool />
    </ToolPage>
  );
}

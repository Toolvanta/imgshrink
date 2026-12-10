import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { BatchResizerTool } from "./Tool";

const SLUG = "batch-image-resizer";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Pick a sizing mode once",
          text: "Choose max longest side, exact cover/contain dimensions, or a percentage scale.",
        },
        {
          title: "Drop a folder or dozens of photos",
          text: "Images process sequentially on your device so tab memory stays stable even on huge batches.",
        },
        {
          title: "Download every resized file in one ZIP",
          text: "Cancel anytime mid-batch or save individual images right from the queue.",
        },
      ]}
      faqs={[
        {
          q: "How many photos can Batch Image Resizer process in one go?",
          a: "Because each image decodes and frees bitmap memory cleanly one by one, browsers comfortably resize dozens to hundreds of photos into a single ZIP without running out of RAM.",
        },
        {
          q: "What does Auto-swap W x H for portrait photos do?",
          a: "When cropping or fitting mixed landscape and portrait shots into an exact box (like 1600 x 1200), upright portrait shots automatically use 1200 x 1600 so faces are never awkwardly cropped.",
        },
      ]}
      about={
        <p>
          Batch Image Resizer is streamlined for catalog folders, blog asset sets, and event galleries where you want
          consistent pixel dimensions across many images quickly without opening a heavy studio UI.
        </p>
      }
    >
      <BatchResizerTool />
    </ToolPage>
  );
}

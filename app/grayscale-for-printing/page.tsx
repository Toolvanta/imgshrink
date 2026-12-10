import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { GrayscalePrintTool } from "./Tool";

const SLUG = "grayscale-for-printing";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop color forms, worksheets, or receipts",
          text: "Load scanned pages, IDs, or photos in bulk cleanly on your device.",
        },
        {
          title: "Turn on Ink-saver mode and lift contrast",
          text: "Strip wasteful grey toner haze while keeping printed headlines, stamps, and tables sharp.",
        },
        {
          title: "Export light-weight black-and-white copies",
          text: "Compare side-by-side and save crisp JPG or PNG files ready to print.",
        },
      ]}
      faqs={[
        {
          q: "How does Ink-saver mode save printer toner?",
          a: "Instead of printing dim grey backgrounds across an entire scanned page, Ink-saver lifts background paper luminance toward white and preserves readable dark ink midtones.",
        },
        {
          q: "Is true grayscale lighter than RGB color files?",
          a: "Yes. Removing color channel variance noticeably drops compressed JPG and PNG size on scanned documents.",
        },
      ]}
      about={
        <p>
          Grayscale for Printing applies Rec. 601 luminance grayscale conversion with optional toner-saving curve lifting
          and local contrast adjustments directly inside your browser.
        </p>
      }
    >
      <GrayscalePrintTool />
    </ToolPage>
  );
}

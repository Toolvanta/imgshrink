import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { HeicToJpgTool } from "./Tool";

const SLUG = "heic-to-jpg";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop Apple HEIC or HEIF files",
          text: "Select iPhone Live Photos or Camera Roll `.heic` / `.heif` images directly from your folder.",
        },
        {
          title: "Pick JPG, PNG, or WebP and quality",
          text: "Keep 92% JPG for crisp universal compatibility on Windows, older browsers, and upload forms.",
        },
        {
          title: "Convert cleanly and save as ZIP",
          text: "Download single converted files or grab the entire batch in one ZIP archive.",
        },
      ]}
      faqs={[
        {
          q: "Does HEIC conversion upload photos from my iPhone?",
          a: "No. Decoding runs locally in your browser using an offline MIT-licensed WebAssembly decoder (`heic-to`) fetched only when a HEIC file is dropped.",
        },
        {
          q: "What quality setting preserves iPhone photo detail best?",
          a: "90% to 92% JPG keeps virtually identical visual detail to Apple HEIC while working on every Windows app and web portal.",
        },
      ]}
      about={
        <p>
          Apple devices save photos in High Efficiency Image Container (HEIC) format to save phone storage, which many
          job portals, desktop programs, and Windows viewers reject. This tool decodes HEIC frames purely in browser
          memory and re-encodes universal JPG, PNG, or WebP files.
        </p>
      }
    >
      <HeicToJpgTool />
    </ToolPage>
  );
}

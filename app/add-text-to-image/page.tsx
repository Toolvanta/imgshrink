import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { AddTextTool } from "./Tool";

const SLUG = "add-text-to-image";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Choose your images",
          text: "Drop a single hero image or a folder batch in JPG, PNG, WebP, HEIC, or BMP.",
        },
        {
          title: "Type your headline or caption",
          text: "Pick Top, Center, Lower Third, or Bottom placement, choose a typeface, and flip Script direction to RTL for Urdu or Arabic captions.",
        },
        {
          title: "Export clean copies",
          text: "Save high-resolution JPG, PNG, or WebP files locally with no watermarks.",
        },
      ]}
      faqs={[
        {
          q: "Does Add Text to Image support Urdu and Arabic script?",
          a: "Yes. Set Script direction to Right-to-left (RTL) so connected Arabic and Urdu characters render in the proper reading direction alongside browser fonts.",
        },
        {
          q: "How do I keep text readable over bright sky or snow?",
          a: "Enable Rounded backdrop plate or Dark outline stroke so letters stay crisp over any background tone.",
        },
        {
          q: "Are fonts loaded externally when drawing text?",
          a: "No. Fonts come strictly from your browser and self-hosted site assets so nothing pings third-party servers.",
        },
      ]}
      about={
        <p>
          Add Text to Image draws sharp multi-line captions, timestamps, headings, and bilingual RTL notes straight onto
          images using native HTML5 Canvas typography, with optional rounded backdrop cards and stroke contrast.
        </p>
      }
    >
      <AddTextTool />
    </ToolPage>
  );
}

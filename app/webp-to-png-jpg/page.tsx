import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { WebpConverterTool } from "./Tool";

const SLUG = "webp-to-png-jpg";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Drop one or many WebP files",
          text: "Add downloaded browser `.webp` graphics, product shots, or transparent stickers.",
        },
        {
          title: "Pick PNG (transparent) or JPG (compact)",
          text: "Choose PNG to preserve transparent cutouts or JPG for universal email, Word, and form compatibility.",
        },
        {
          title: "Save locally in one click or ZIP",
          text: "Export converted files right away with zero server uploads.",
        },
      ]}
      faqs={[
        {
          q: "Will converting WebP to PNG keep transparent backgrounds?",
          a: "Yes. PNG keeps the full alpha channel intact. Only JPG flattens transparency onto the solid background color.",
        },
        {
          q: "Why do websites save images as .webp when older programs cannot open them?",
          a: "Modern browsers download Google WebP because it is lighter than JPG and PNG, but legacy Office apps and older upload portals still demand `.jpg` or `.png`.",
        },
      ]}
      about={
        <p>
          WebP to PNG &amp; JPG Converter decodes `.webp` images cleanly in browser memory and exports compatible PNG or
          JPG copies in bulk without uploading files to any server.
        </p>
      }
    >
      <WebpConverterTool />
    </ToolPage>
  );
}

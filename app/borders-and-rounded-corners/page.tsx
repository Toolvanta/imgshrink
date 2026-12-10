import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { BordersTool } from "./Tool";

const SLUG = "borders-and-rounded-corners";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Add photos or UI screenshots",
          text: "Drop product cards, avatars, or print shots cleanly from disk.",
        },
        {
          title: "Pick border thickness and corner roundness",
          text: "Slide Corner radius to 100% for circular avatars, choose a mat color or transparent PNG backdrop, or add a Polaroid caption footer.",
        },
        {
          title: "Download framed PNG, WebP, or JPG files",
          text: "Keep transparent rounded corners in PNG/WebP or flatten nicely for print.",
        },
      ]}
      faqs={[
        {
          q: "How do I save rounded corners with transparent outside edges?",
          a: "Enable Transparent outer area, choose PNG or WebP under Output format, and adjust Corner radius.",
        },
        {
          q: "Can I make a circular avatar badge?",
          a: "Yes. Set Frame border to 0 px, slide Corner radius to 100%, use a square photo (or make one square first), and export as PNG.",
        },
        {
          q: "Why does JPG fill transparent corners with white?",
          a: "JPG does not support alpha transparency, so opaque JPG exports automatically flatten onto white.",
        },
      ]}
      about={
        <p>
          Borders &amp; Rounded Corners frames portraits, app screenshots, and avatar cutouts using smooth clipped
          rounded rectangles, drop shadows, transparent margins, and optional gallery-style bottom captions in batch.
        </p>
      }
    >
      <BordersTool />
    </ToolPage>
  );
}

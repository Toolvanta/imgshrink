import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { VisaCheckerTool } from "./Tool";

const SLUG = "visa-photo-checker";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Choose your destination country rule",
          text: "Pick US 2 x 2 in, UK, EU Schengen, Pakistan NADRA, India, UAE, Canada, Australia, Saudi Arabia, or China.",
        },
        {
          title: "Drop your prepared digital ID photo",
          text: "The checker inspects file format, pixel aspect ratio, 300 DPI readiness, KB limit, and background brightness.",
        },
        {
          title: "Fix any warning cleanly offline",
          text: "Jump directly to Passport & ID Photo Maker or Photo KB Resizer if any check needs adjustment.",
        },
      ]}
      faqs={[
        {
          q: "Where do the country rules in Visa Photo Checker come from?",
          a: "Each preset links directly to the publishing government agency (for example U.S. Department of State, GOV.UK, European Commission, NADRA, Passport Seva, or IRCC) and covers aspect ratio, pixel weight, and backdrop checks.",
        },
        {
          q: "Does checking my passport photo upload it to a server?",
          a: "No. Pixel luminance, aspect ratio, and file weight run strictly in your browser.",
        },
      ]}
      about={
        <p>
          Visa &amp; Passport Photo Checker validates prepared biometric headshots locally before upload so portals do
          not reject files over subtle ratio mismatches, heavy byte counts, dark paper edges, or unsupported PNG/HEIC
          formats.
        </p>
      }
    >
      <VisaCheckerTool />
    </ToolPage>
  );
}

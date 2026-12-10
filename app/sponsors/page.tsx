import { staticPageMetadata } from "#shared/seo";
import { SponsorsPageView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "sponsors", {
  title: `Sponsor ${site.name}`,
  description: `Put your brand beside free browser image tools used for forms, social media and print layouts. View current sponsor slots.`,
});

export default function Page() {
  return <SponsorsPageView site={site} />;
}

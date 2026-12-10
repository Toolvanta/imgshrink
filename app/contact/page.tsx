import { staticPageMetadata } from "#shared/seo";
import { ContactPageView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "contact", {
  title: `Contact - ${site.name}`,
  description: `Email or message Shoaib Arif about ${site.name}: bug reports, portal specifications, tool ideas and sponsorship.`,
});

export default function Page() {
  return <ContactPageView site={site} />;
}

import { staticPageMetadata } from "#shared/seo";
import { DisclaimerPageView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "disclaimer", {
  title: `Accuracy Disclaimer - ${site.name}`,
  description: `Important accuracy notice for ID photos, passport sheets, print layouts and file size presets on ${site.name}.`,
});

export default function Page() {
  return <DisclaimerPageView site={site} lastUpdated={site.extendedPages?.lastUpdated} />;
}

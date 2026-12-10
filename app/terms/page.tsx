import { staticPageMetadata } from "#shared/seo";
import { TermsPageView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "terms", {
  title: `Terms of Use - ${site.name}`,
  description: `Terms of use for ${site.name}: free browser utilities provided as-is, acceptable use, and governing law.`,
});

export default function Page() {
  return <TermsPageView site={site} lastUpdated={site.extendedPages?.lastUpdated} />;
}

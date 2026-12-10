import { staticPageMetadata } from "#shared/seo";
import { AboutPageView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "about", {
  title: `About ${site.name}`,
  description: `Who builds ${site.name}, why every tool runs privately inside your browser, and how to reach the maker Shoaib Arif.`,
});

export default function Page() {
  return <AboutPageView site={site} />;
}

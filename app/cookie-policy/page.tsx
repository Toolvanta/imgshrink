import { staticPageMetadata } from "#shared/seo";
import { CookiePolicyView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "cookie-policy", {
  title: `Cookie Policy - ${site.name}`,
  description: `Every cookie and browser storage key ${site.name} uses, what each one does, retention durations, and how to update consent.`,
});

export default function Page() {
  return <CookiePolicyView site={site} lastUpdated={site.extendedPages?.lastUpdated} />;
}

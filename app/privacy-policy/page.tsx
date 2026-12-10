import { staticPageMetadata } from "#shared/seo";
import { PrivacyPolicyView } from "#shared/ui";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "privacy-policy", {
  title: `Privacy Policy - ${site.name}`,
  description: `How ${site.name} handles your data: images stay on your device, optional analytics wait for consent, and stored keys are clearable.`,
});

export default function Page() {
  return <PrivacyPolicyView site={site} lastUpdated={site.extendedPages?.lastUpdated} />;
}

import { staticPageMetadata } from "#shared/seo";
import { ContactPageView } from "#shared/ui";
import { getLocaleDict, getLocalizedSite, LOCALIZED_PARAMS } from "../../../lib/i18nCatalog";
import { site } from "../../../site.config";

export function generateStaticParams() {
  return LOCALIZED_PARAMS;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const locSite = getLocalizedSite(site, locale);
  const dict = getLocaleDict(locale);
  return staticPageMetadata(locSite, "contact", {
    locale,
    title: `${dict.nav.contact} - ${locSite.name}`,
    description: dict.ui.footerOwner,
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <ContactPageView site={getLocalizedSite(site, locale)} locale={locale} />;
}

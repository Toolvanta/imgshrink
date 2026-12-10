import { staticPageMetadata } from "#shared/seo";
import { TermsPageView } from "#shared/ui";
import { getLocaleDict, getLocalizedSite, LOCALIZED_PARAMS } from "../../../lib/i18nCatalog";
import { site } from "../../../site.config";

export function generateStaticParams() {
  return LOCALIZED_PARAMS;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const locSite = getLocalizedSite(site, locale);
  const dict = getLocaleDict(locale);
  return staticPageMetadata(locSite, "terms", {
    locale,
    title: `${dict.nav.terms} - ${locSite.name}`,
    description: dict.ui.heroIntro,
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <TermsPageView site={getLocalizedSite(site, locale)} locale={locale} />;
}

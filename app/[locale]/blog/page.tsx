import { staticPageMetadata } from "#shared/seo";
import { BlogIndexView } from "#shared/ui";
import { BLOG_POSTS } from "../../../content/blog-meta";
import { getLocaleDict, getLocalizedSite, LOCALIZED_PARAMS } from "../../../lib/i18nCatalog";
import { site } from "../../../site.config";

export function generateStaticParams() {
  return LOCALIZED_PARAMS;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const locSite = getLocalizedSite(site, locale);
  const dict = getLocaleDict(locale);
  return staticPageMetadata(locSite, "blog", {
    locale,
    title: `${dict.nav.blog} - ${locSite.name}`,
    description: dict.ui.blogHeading,
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <BlogIndexView site={getLocalizedSite(site, locale)} posts={BLOG_POSTS} locale={locale} />;
}

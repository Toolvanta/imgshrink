import { notFound } from "next/navigation";
import { NON_EN_LOCALES } from "#shared/core";
import { blogOgImageUrl, staticPageMetadata } from "#shared/seo";
import { BlogPostView } from "#shared/ui";
import { BLOG_POSTS } from "../../../../content/blog-meta";
import { JpgPngWebpArticle, PhotoUnder50KbArticle } from "../../../../content/posts";
import { getLocalizedSite } from "../../../../lib/i18nCatalog";
import { site } from "../../../../site.config";

export function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of NON_EN_LOCALES) {
    for (const p of BLOG_POSTS) {
      params.push({ locale, slug: p.slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return {};
  const locSite = getLocalizedSite(site, locale);
  return staticPageMetadata(locSite, `blog/${post.slug}`, {
    locale,
    title: `${post.title} - ${locSite.name}`,
    description: post.description,
    ogImage: blogOgImageUrl(locSite, post.slug),
    keywords: post.keywords,
    type: "article",
    publishedTime: post.datePublished,
    modifiedTime: post.dateModified,
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  const locSite = getLocalizedSite(site, locale);

  return (
    <BlogPostView site={locSite} post={post} allPosts={BLOG_POSTS} locale={locale}>
      {slug === "photo-under-50kb-for-online-forms" ? <PhotoUnder50KbArticle /> : <JpgPngWebpArticle />}
    </BlogPostView>
  );
}

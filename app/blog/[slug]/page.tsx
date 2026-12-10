import { notFound } from "next/navigation";
import { blogOgImageUrl, staticPageMetadata } from "#shared/seo";
import { BlogPostView } from "#shared/ui";
import { BLOG_POSTS } from "../../../content/blog-meta";
import { JpgPngWebpArticle, PhotoUnder50KbArticle } from "../../../content/posts";
import { site } from "../../../site.config";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return {};
  return staticPageMetadata(site, `blog/${post.slug}`, {
    title: `${post.title} - ${site.name}`,
    description: post.description,
    ogImage: blogOgImageUrl(site, post.slug),
    keywords: post.keywords,
    type: "article",
    publishedTime: post.datePublished,
    modifiedTime: post.dateModified,
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <BlogPostView site={site} post={post} allPosts={BLOG_POSTS}>
      {slug === "photo-under-50kb-for-online-forms" ? <PhotoUnder50KbArticle /> : <JpgPngWebpArticle />}
    </BlogPostView>
  );
}

import { staticPageMetadata } from "#shared/seo";
import { BlogIndexView } from "#shared/ui";
import { BLOG_POSTS } from "../../content/blog-meta";
import { site } from "../../site.config";

export const metadata = staticPageMetadata(site, "blog", {
  title: `Blog - Practical Image Guides - ${site.name}`,
  description: "Practical image walkthroughs with real byte measurements for exam portals, ID photos, formats and fast web assets.",
});

export default function Page() {
  return <BlogIndexView site={site} posts={BLOG_POSTS} />;
}

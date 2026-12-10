import { pageUrl } from "#shared/seo";
import { BLOG_POSTS } from "../../../content/blog-meta";
import { site } from "../../../site.config";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = [...BLOG_POSTS]
    .sort((a, b) => (a.datePublished < b.datePublished ? 1 : -1))
    .map((p) => {
      const link = pageUrl(site, `blog/${p.slug}`);
      return [
        "    <item>",
        `      <title>${esc(p.title)}</title>`,
        `      <link>${esc(link)}</link>`,
        `      <guid isPermaLink="true">${esc(link)}</guid>`,
        `      <pubDate>${new Date(p.datePublished).toUTCString()}</pubDate>`,
        `      <description>${esc(p.description)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${esc(site.name)} Blog</title>`,
    `    <link>${esc(pageUrl(site, "blog"))}</link>`,
    `    <description>${esc(site.description)}</description>`,
    "    <language>en</language>",
    items,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

import Link from "next/link";
import { localizedPath, pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { BLOG_POSTS } from "../../content/blog-meta";
import { getLocaleDict, getLocalizedSite, LOCALIZED_PARAMS } from "../../lib/i18nCatalog";
import { site } from "../../site.config";
import { ImageConverter } from "../ImageConverter";

export function generateStaticParams() {
  return LOCALIZED_PARAMS;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const locSite = getLocalizedSite(site, locale);
  const homeTool = locSite.tools[0];
  return pageMetadata(locSite, "", {
    locale,
    title: homeTool?.h1 ?? locSite.name,
    description: homeTool?.description ?? locSite.description,
  });
}

export default async function LocalizedHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const locSite = getLocalizedSite(site, locale);
  const dict = getLocaleDict(locale);
  const groups = locSite.navGroups ?? [];
  const toolMap = new Map(locSite.tools.filter((t) => t.ready).map((t) => [t.slug, t]));

  return (
    <ToolPage
      site={locSite}
      slug=""
      locale={locale}
      steps={[
        {
          title: dict.tools[""].name,
          text: dict.ui.heroIntro,
        },
        {
          title: dict.groups["Convert & Compress"],
          text: dict.tools[""].intro,
        },
        {
          title: dict.ui.openTool,
          text: dict.ui.directoryIntro,
        },
      ]}
      faqs={[]}
      about={
        <div style={{ display: "grid", gap: "2rem" }}>
          <section aria-label={dict.ui.directoryHeading}>
            <h2>{dict.ui.directoryHeading}</h2>
            <p className="tk-muted">{dict.ui.directoryIntro}</p>
            <div className="is-cat-grid">
              {groups.map((grp) => {
                const items = grp.slugs
                  .map((s) => toolMap.get(s))
                  .filter((x): x is NonNullable<typeof x> => Boolean(x));
                if (!items.length) return null;
                return (
                  <div key={grp.label} className="is-cat-card">
                    <h3>{grp.label}</h3>
                    <ul className="is-cat-tools">
                      {items.map((t) => (
                        <li key={t.slug}>
                          <Link href={localizedPath(t.slug, locale)}>
                            <strong>{t.name}</strong>
                            <span>{t.description}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-label={dict.ui.blogHeading}>
            <h2>{dict.ui.blogHeading}</h2>
            <div className="tk-related-grid">
              {BLOG_POSTS.map((post) => (
                <Link key={post.slug} href={localizedPath(`blog/${post.slug}`, locale)} className="tk-related-card">
                  <strong>{post.title}</strong>
                  <span>{post.description}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      }
    >
      <ImageConverter />
    </ToolPage>
  );
}

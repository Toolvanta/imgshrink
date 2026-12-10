import { notFound } from "next/navigation";
import { NON_EN_LOCALES } from "#shared/core";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { getLocalizedSite } from "../../../lib/i18nCatalog";
import { site } from "../../../site.config";
import { LocaleToolClient } from "./LocaleToolClient";

const SUB_SLUGS = site.tools.filter((t) => t.ready && t.slug !== "").map((t) => t.slug);

export function generateStaticParams() {
  const params: { locale: string; tool: string }[] = [];
  for (const locale of NON_EN_LOCALES) {
    for (const tool of SUB_SLUGS) {
      params.push({ locale, tool });
    }
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; tool: string }> }) {
  const { locale, tool } = await params;
  const locSite = getLocalizedSite(site, locale);
  const meta = locSite.tools.find((t) => t.slug === tool);
  if (!meta) return {};
  return pageMetadata(locSite, tool, {
    locale,
    title: meta.h1 ?? meta.name,
    description: meta.description,
  });
}

export default async function LocalizedToolPage({ params }: { params: Promise<{ locale: string; tool: string }> }) {
  const { locale, tool } = await params;
  const locSite = getLocalizedSite(site, locale);
  const entry = locSite.tools.find((t) => t.slug === tool && t.ready);
  if (!entry) notFound();

  return (
    <ToolPage
      site={locSite}
      slug={tool}
      locale={locale}
      steps={[
        {
          title: entry.name,
          text: entry.intro ?? entry.description,
        },
        {
          title: "100% Private Browser Processing",
          text: "HTML5 Canvas & WebAssembly run directly on your device with zero uploads.",
        },
      ]}
      faqs={[
        {
          q: entry.name,
          a: entry.description,
        },
      ]}
      about={<p>{entry.intro ?? entry.description}</p>}
    >
      <LocaleToolClient slug={tool} />
    </ToolPage>
  );
}

import { IBM_Plex_Sans_Arabic, Mukta, Noto_Nastaliq_Urdu } from "next/font/google";
import { notFound } from "next/navigation";
import { getLocaleMeta } from "#shared/core";
import { LOCALIZED_PARAMS, isSupportedLocale } from "../../lib/i18nCatalog";

const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-ar",
  display: "swap",
});

const urduFont = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-ur",
  display: "swap",
});

const hindiFont = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-hi",
  display: "swap",
});

export function generateStaticParams() {
  return LOCALIZED_PARAMS;
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") notFound();
  const meta = getLocaleMeta(locale);

  return (
    <div
      lang={meta.bcp47}
      dir={meta.dir}
      data-locale={locale}
      className={`${arabicFont.variable} ${urduFont.variable} ${hindiFont.variable}`}
    >
      {children}
    </div>
  );
}

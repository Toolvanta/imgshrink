import type { SiteConfig } from "#shared/seo";
import { NON_EN_LOCALES, type LocaleCode } from "#shared/core";
import enDict from "../messages/en.json" with { type: "json" };
import hiDict from "../messages/hi.json" with { type: "json" };
import urDict from "../messages/ur.json" with { type: "json" };
import esDict from "../messages/es.json" with { type: "json" };
import ptDict from "../messages/pt.json" with { type: "json" };
import idDict from "../messages/id.json" with { type: "json" };
import arDict from "../messages/ar.json" with { type: "json" };
import frDict from "../messages/fr.json" with { type: "json" };
import deDict from "../messages/de.json" with { type: "json" };
import ruDict from "../messages/ru.json" with { type: "json" };
import zhDict from "../messages/zh.json" with { type: "json" };

export type LocaleMessages = typeof enDict;

const DICTIONARIES: Record<LocaleCode, LocaleMessages> = {
  en: enDict,
  hi: hiDict,
  ur: urDict,
  es: esDict,
  pt: ptDict,
  id: idDict,
  ar: arDict,
  fr: frDict,
  de: deDict,
  ru: ruDict,
  zh: zhDict,
};

export const LOCALIZED_PARAMS = NON_EN_LOCALES.map((locale) => ({ locale }));

export function isSupportedLocale(locale: string): locale is LocaleCode {
  return locale in DICTIONARIES;
}

export function getLocaleDict(locale?: string): LocaleMessages {
  if (locale && locale in DICTIONARIES) {
    return DICTIONARIES[locale as LocaleCode];
  }
  return enDict;
}

/** Produces a locale-translated copy of SiteConfig for Server Components & metadata. */
export function getLocalizedSite(base: SiteConfig, locale = "en"): SiteConfig {
  const dict = getLocaleDict(locale);
  const toolsMap = dict.tools as Record<
    string,
    { name?: string; h1?: string; description?: string; intro?: string }
  >;
  const groupsMap = dict.groups as Record<string, string>;
  const mapGroupLabel = (raw: string): string => {
    if (groupsMap[raw]) return groupsMap[raw];
    if (raw === "Convert" || raw === "Compress") return groupsMap["Convert & Compress"] ?? raw;
    if (raw === "Forms & ID") return groupsMap["Passport, Print & Forms"] ?? raw;
    if (raw === "Edit & Effects") return groupsMap["Edit & Watermark"] ?? raw;
    return raw;
  };

  return {
    ...base,
    navGroups: base.navGroups?.map((g) => ({
      ...g,
      label: mapGroupLabel(g.label),
    })),
    tools: base.tools.map((t) => {
      const tr = toolsMap[t.slug];
      if (!tr) return t;
      return {
        ...t,
        name: tr.name ?? t.name,
        h1: tr.h1 ?? t.h1,
        description: tr.description ?? t.description,
        intro: tr.intro ?? t.intro,
      };
    }),
  };
}

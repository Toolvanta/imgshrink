import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NON_EN_LOCALES } from "../../../packages/core/src/i18n.ts";
import { site } from "../site.config.ts";
import { getLocaleDict, getLocalizedSite } from "./i18nCatalog.ts";

describe("i18nCatalog", () => {
  it("provides full 33-tool translations with zero em/en dashes for all 11 locales", () => {
    const allLocales = ["en", ...NON_EN_LOCALES];
    for (const loc of allLocales) {
      const dict = getLocaleDict(loc);
      const raw = JSON.stringify(dict);
      assert.equal(/[\u2013\u2014]/.test(raw), false, `${loc} dictionary contains em/en dash`);

      const translated = getLocalizedSite(site, loc);
      assert.equal(translated.tools.length, site.tools.length);
      for (const tool of translated.tools) {
        assert.ok(tool.name.length > 0, `${loc} missing name for ${tool.slug}`);
        assert.ok(tool.h1 && tool.h1.length > 0, `${loc} missing h1 for ${tool.slug}`);
        assert.ok(tool.description.length > 0, `${loc} missing description for ${tool.slug}`);
      }
      if (loc !== "en") {
        // Spot check home tool translated from English default name
        assert.notEqual(translated.tools[0].h1, site.tools[0].h1);
      }
    }
  });
});

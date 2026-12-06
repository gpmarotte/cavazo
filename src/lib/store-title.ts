import "server-only";

import { getTranslations } from "next-intl/server";

import { getTextOverride } from "@/i18n/merge-messages";

import { getStoreSettings } from "./store";

/**
 * The store's homepage headline: the two parts of the hero title, with the
 * store's text overrides applied for the current locale.
 */
export async function getStoreHeadline(locale: string): Promise<string> {
  const [settings, t] = await Promise.all([
    getStoreSettings(),
    getTranslations({ locale, namespace: "Home" }),
  ]);

  const titleStart =
    getTextOverride(settings?.textOverrides, locale, "Home", "titleStart") ??
    t("titleStart");
  const titleHighlight =
    getTextOverride(settings?.textOverrides, locale, "Home", "titleHighlight") ??
    t("titleHighlight");

  return `${titleStart} ${titleHighlight}`;
}

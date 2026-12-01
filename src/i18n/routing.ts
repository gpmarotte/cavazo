import { defineRouting } from "next-intl/routing";

/**
 * Locale routing. Every public and admin path is prefixed with the locale
 * (`/en/catalog`, `/es/catalog`), including the default locale.
 */
export const routing = defineRouting({
  locales: ["en", "es"],
  defaultLocale: "en",
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];

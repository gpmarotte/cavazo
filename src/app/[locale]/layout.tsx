import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dropzone/styles.css";
import "../globals.css";
import { ColorSchemeScript, mantineHtmlProps, MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { CartProvider } from "@/components/cart/CartProvider";
import { applyTextOverrides, getTextOverride } from "@/i18n/merge-messages";
import { routing } from "@/i18n/routing";
import {
  getCurrentStore,
  getStoreBaseUrl,
  getStoreSettings,
} from "@/lib/store";
import {
  DEFAULT_PRIMARY_COLOR,
  getStoreTheme,
  normalizeHexColor,
} from "@/theme/mantine";
import { storeFontClassNames } from "@/theme/store-font-files";

import classes from "./layout.module.css";

// Branding is request-scoped, so the shared shell cannot be prerendered.
export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;

  // Requests like /favicon.ico can fall through to this dynamic segment with a
  // non-locale first segment. Treat them as not found before next-intl tries to
  // load a message catalogue for an invalid locale.
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata" });
  const [store, settings] = await Promise.all([
    getCurrentStore(),
    getStoreSettings(),
  ]);
  const brandName = settings?.brandName?.trim() || store?.name || "Cavazo";

  const title =
    getTextOverride(settings?.textOverrides, locale, "Metadata", "siteTitle") ??
    t("siteTitle");
  const description =
    getTextOverride(
      settings?.textOverrides,
      locale,
      "Metadata",
      "siteDescription"
    ) ?? t("siteDescription");

  let metadataBase: URL;
  try {
    metadataBase = new URL(await getStoreBaseUrl());
  } catch {
    metadataBase = new URL("http://localhost:3000");
  }

  return {
    metadataBase,
    title,
    description,
    icons: settings?.faviconUrl ? { icon: settings.faviconUrl } : undefined,
    openGraph: {
      type: "website",
      siteName: brandName,
      title,
      description,
      locale: locale === "es" ? "es_ES" : "en_US",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const tHeader = await getTranslations({ locale, namespace: "Header" });
  const settings = await getStoreSettings();
  const storeTheme = getStoreTheme(settings);

  const baseMessages = await getMessages();
  const messages = settings?.textOverrides
    ? applyTextOverrides(baseMessages, settings.textOverrides, locale)
    : baseMessages;

  const primary =
    normalizeHexColor(settings?.primaryColor) ?? DEFAULT_PRIMARY_COLOR;
  const secondary = normalizeHexColor(settings?.secondaryColor) ?? primary;

  return (
    <html lang={locale} {...mantineHtmlProps} className={storeFontClassNames}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
        <style>{`:root{--brand-primary:${primary};--brand-secondary:${secondary};}`}</style>
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <MantineProvider theme={storeTheme} defaultColorScheme="light">
            <Notifications />
            <CartProvider>
              <a href="#main" className={classes.skipLink}>
                {tHeader("skipToContent")}
              </a>
              <main id="main" tabIndex={-1}>
                {children}
              </main>
            </CartProvider>
          </MantineProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

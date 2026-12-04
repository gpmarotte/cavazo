import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dropzone/styles.css";
import "../globals.css";
import { ColorSchemeScript, mantineHtmlProps, MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { CartProvider } from "@/components/cart/CartProvider";
import { routing } from "@/i18n/routing";
import { getCurrentStore, getStoreBaseUrl } from "@/lib/store";
import { theme } from "@/theme/mantine";

import classes from "./layout.module.css";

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
  const title = t("siteTitle");
  const description = t("siteDescription");

  // The store's custom domain (or the current subdomain / host) is the
  // canonical base for absolute URLs in metadata.
  const store = await getCurrentStore();
  const brandName = store?.name ?? "Cavazo";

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

  return (
    <html lang={locale} {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body>
        <NextIntlClientProvider>
          <MantineProvider theme={theme} defaultColorScheme="light">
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

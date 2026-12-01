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
import { SiteHeader } from "@/components/SiteHeader";
import { CartProvider } from "@/components/cart/CartProvider";
import { routing } from "@/i18n/routing";
import { theme } from "@/theme/mantine";

import classes from "./layout.module.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

function resolveMetadataBase(): URL {
  const fallback = "http://localhost:3000";
  try {
    return new URL(process.env.APP_URL ?? fallback);
  } catch {
    return new URL(fallback);
  }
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

  return {
    metadataBase: resolveMetadataBase(),
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Cavazo",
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
              <SiteHeader />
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

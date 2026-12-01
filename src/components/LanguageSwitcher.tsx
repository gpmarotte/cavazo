"use client";

import { Button, Group } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

import { type Locale, routing } from "@/i18n/routing";
import { usePathname } from "@/i18n/navigation";

const LANGUAGE_LABELS: Record<Locale, string> = {
  en: "EN",
  es: "ES",
};

/**
 * Language links. Each one points at the same page in the other locale, keeping
 * the query string (e.g. the active catalog category).
 *
 * These are plain anchors, so switching is a full page load on purpose. The
 * locale segment is the root layout, which holds `<html>` and the color-scheme
 * script. Re-rendering it on the client would try to render a `<script>` tag,
 * which React doesn't execute.
 */
export function LanguageSwitcher() {
  const currentLocale = useLocale() as Locale;
  const t = useTranslations("Header");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return (
    <Group gap={4} wrap="nowrap" role="group" aria-label={t("language")}>
      {routing.locales.map((locale) => {
        const active = locale === currentLocale;
        return (
          <Button
            key={locale}
            component="a"
            href={`/${locale}${pathname === "/" ? "" : pathname}${query ? `?${query}` : ""}`}
            hrefLang={locale}
            lang={locale}
            size="compact-sm"
            radius="md"
            variant={active ? "filled" : "default"}
            aria-current={active ? "true" : undefined}
          >
            {LANGUAGE_LABELS[locale]}
          </Button>
        );
      })}
    </Group>
  );
}

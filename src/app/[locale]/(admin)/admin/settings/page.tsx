import { Stack, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import {
  BrandingForm,
  type BrandingFormValues,
} from "@/components/admin/BrandingForm";
import { DEFAULT_CURRENCY } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { getStoreSettings } from "@/lib/store";
import { SYSTEM_FONT } from "@/theme/store-fonts";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/settings">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminSettings") };
}

function readOverride(overrides: unknown, locale: string, key: string): string {
  if (!overrides || typeof overrides !== "object") {
    return "";
  }
  const localeOverrides = (overrides as Record<string, unknown>)[locale];
  if (!localeOverrides || typeof localeOverrides !== "object") {
    return "";
  }
  const home = (localeOverrides as Record<string, unknown>).Home;
  if (!home || typeof home !== "object") {
    return "";
  }
  const value = (home as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

/**
 * Currency options come from the runtime's CLDR data. Building them on the
 * server keeps the serialized labels identical during hydration.
 */
function buildCurrencyOptions(locale: string, current: string) {
  let codes: string[] = [];
  try {
    codes = Intl.supportedValuesOf("currency");
  } catch {
    codes = [];
  }

  let display: Intl.DisplayNames | null = null;
  try {
    display = new Intl.DisplayNames(locale, { type: "currency" });
  } catch {
    display = null;
  }

  const unique = new Set(codes);
  unique.add(current);

  return [...unique].sort().map((code) => {
    let name = "";
    try {
      name = display?.of(code) ?? "";
    } catch {
      name = "";
    }
    return {
      value: code,
      label: name && name !== code ? `${code} — ${name}` : code,
    };
  });
}

export default async function AdminSettingsPage() {
  await requireRole("STORE_ADMIN");
  const [settings, locale] = await Promise.all([
    getStoreSettings(),
    getLocale(),
  ]);
  const t = await getTranslations("Branding");
  const currency = settings?.currency ?? DEFAULT_CURRENCY;

  const initialValues: BrandingFormValues = {
    brandName: settings?.brandName ?? "",
    primaryColor: settings?.primaryColor ?? "",
    fontFamily: settings?.fontFamily ?? SYSTEM_FONT,
    currency,
    logoUrl: settings?.logoUrl ?? "",
    faviconUrl: settings?.faviconUrl ?? "",
    heroImageUrl: settings?.heroImageUrl ?? "",
    contactEmail: settings?.contactEmail ?? "",
    whatsappUrl: settings?.whatsappUrl ?? "",
    instagramUrl: settings?.instagramUrl ?? "",
    facebookUrl: settings?.facebookUrl ?? "",
    textStartEn: readOverride(settings?.textOverrides, "en", "titleStart"),
    textHighlightEn: readOverride(
      settings?.textOverrides,
      "en",
      "titleHighlight"
    ),
    textSubtitleEn: readOverride(settings?.textOverrides, "en", "subtitle"),
    textStartEs: readOverride(settings?.textOverrides, "es", "titleStart"),
    textHighlightEs: readOverride(
      settings?.textOverrides,
      "es",
      "titleHighlight"
    ),
    textSubtitleEs: readOverride(settings?.textOverrides, "es", "subtitle"),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>
      <BrandingForm
        initialValues={initialValues}
        currencyOptions={buildCurrencyOptions(locale, currency)}
      />
    </Stack>
  );
}

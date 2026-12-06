import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import {
  BrandingForm,
  type BrandingFormValues,
} from "@/components/admin/BrandingForm";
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

export default async function AdminSettingsPage() {
  await requireRole("STORE_ADMIN");
  const settings = await getStoreSettings();
  const t = await getTranslations("Branding");

  const initialValues: BrandingFormValues = {
    brandName: settings?.brandName ?? "",
    primaryColor: settings?.primaryColor ?? "",
    fontFamily: settings?.fontFamily ?? SYSTEM_FONT,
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
      <BrandingForm initialValues={initialValues} />
    </Stack>
  );
}

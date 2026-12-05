import { Container, Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { PlatformHeader } from "@/components/platform/PlatformHeader";
import { PlatformNav } from "@/components/platform/PlatformNav";
import platformClasses from "@/components/platform/platform.module.css";
import { requirePlatformAdmin } from "@/lib/roles";

// Reads the session at render time, so it cannot be prerendered.
export const instant = false;

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]/platform">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("platform") };
}

export default async function PlatformLayout({
  children,
}: LayoutProps<"/[locale]/platform">) {
  await requirePlatformAdmin();
  const t = await getTranslations("Platform");

  return (
    <>
      <PlatformHeader />
      <Container size="lg" py="md">
        <Stack gap={2} mb="sm">
          <Title order={1} size="h4" fw={700}>
            {t("title")}
          </Title>
          <Text size="sm" className={platformClasses.muted}>
            {t("subtitle")}
          </Text>
        </Stack>
        <PlatformNav />
        {children}
      </Container>
    </>
  );
}

import { Container, Paper, Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { getCurrentStore } from "@/lib/store";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/subscription">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("subscription") };
}

/**
 * Shown when the Proxy detects a suspended or past-due store. Kept outside the
 * `(site)` route group so it renders without the storefront header.
 *
 * Reads the resolved store at render time, so it cannot be prerendered into the
 * static shell.
 */
export const instant = false;

export default async function SubscriptionPage() {
  const store = await getCurrentStore();
  const t = await getTranslations("Subscription");

  return (
    <Container size="sm" py={80}>
      <Paper withBorder p="xl" radius="md">
        <Stack gap="sm">
          <Title order={1}>{t("title")}</Title>
          <Text c="dimmed">
            {store ? t("bodyWithStore", { store: store.name }) : t("body")}
          </Text>
          <Text size="sm" c="dimmed">
            {t("contact")}
          </Text>
        </Stack>
      </Paper>
    </Container>
  );
}

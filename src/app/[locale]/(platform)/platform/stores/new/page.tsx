import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { StoreForm } from "@/components/platform/StoreForm";

export default async function NewStorePage() {
  const t = await getTranslations("Platform.newStore");

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>
      <StoreForm />
    </Stack>
  );
}

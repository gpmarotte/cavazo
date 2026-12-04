import { Card, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

export default async function PlatformSettingsPage() {
  const t = await getTranslations("Platform.settings");
  const tPlan = await getTranslations("Platform.plan");

  const plans = [
    { tier: "FREE" as const, description: t("freeDescription") },
    { tier: "PRO" as const, description: t("proDescription") },
  ];

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>

      <div>
        <Title order={3} size="h4" mb="xs">
          {t("plansTitle")}
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {plans.map((plan) => (
            <Card key={plan.tier} withBorder padding="lg" radius="md">
              <Title order={4}>{tPlan(plan.tier)}</Title>
              <Text size="sm" c="dimmed" mt={4}>
                {plan.description}
              </Text>
            </Card>
          ))}
        </SimpleGrid>
        <Text size="sm" c="dimmed" mt="md">
          {t("plansNote")}
        </Text>
      </div>
    </Stack>
  );
}

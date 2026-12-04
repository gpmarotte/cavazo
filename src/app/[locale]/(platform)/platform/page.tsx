import { Button, Card, Group, SimpleGrid, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { getPlatformStats } from "@/lib/platform";

export default async function PlatformDashboardPage() {
  const stats = await getPlatformStats();
  const locale = await getLocale();
  const t = await getTranslations("Platform.dashboard");

  const cards = [
    { label: t("totalStores"), value: stats.totalStores },
    { label: t("active"), value: stats.active },
    { label: t("trial"), value: stats.trial },
    { label: t("pastDue"), value: stats.pastDue },
    { label: t("suspended"), value: stats.suspended },
    { label: t("totalOrders"), value: stats.totalOrders },
    { label: t("totalProducts"), value: stats.totalProducts },
  ];

  return (
    <div>
      <Group mb="md" gap="sm">
        <Button component="a" href={`/${locale}/platform/stores`}>
          {t("viewStores")}
        </Button>
        <Button
          component="a"
          href={`/${locale}/platform/stores/new`}
          variant="default"
        >
          {t("newStore")}
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        {cards.map((card) => (
          <Card key={card.label} withBorder padding="lg" radius="md">
            <Text size="sm" c="dimmed">
              {card.label}
            </Text>
            <Title order={2}>{card.value}</Title>
          </Card>
        ))}
      </SimpleGrid>
    </div>
  );
}

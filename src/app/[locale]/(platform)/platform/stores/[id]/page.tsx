import { notFound } from "next/navigation";
import {
  Badge,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { StoreControls } from "@/components/platform/StoreControls";
import type { StoreStatus } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { getStoreDetail } from "@/lib/platform";

// Reads request-scoped session + store data.
export const instant = false;

const STATUS_COLORS: Record<StoreStatus, string> = {
  ACTIVE: "green",
  TRIAL: "blue",
  PAST_DUE: "orange",
  SUSPENDED: "red",
};

export default async function PlatformStoreDetailPage(
  props: PageProps<"/[locale]/platform/stores/[id]">
) {
  const { id } = await props.params;
  const store = await getStoreDetail(id);

  if (!store) {
    notFound();
  }

  const t = await getTranslations("Platform.store");
  const tPlatform = await getTranslations("Platform");
  const format = await getFormatter();
  const locale = await getLocale();

  return (
    <Stack gap="lg">
      <div>
        <Link href="/platform/stores" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" c="dimmed">
            {t("backToStores")}
          </Text>
        </Link>

        <Group gap="sm" mt={8} wrap="wrap">
          <Title order={2}>{store.name}</Title>
          <Badge
            color={STATUS_COLORS[store.status]}
            variant="light"
            tt="none"
          >
            {tPlatform(`status.${store.status}`)}
          </Badge>
          <Badge variant="light" tt="none">
            {tPlatform(`plan.${store.plan}`)}
          </Badge>
          <Button
            component="a"
            href={`/${locale}/platform/stores/${store.id}/billing`}
            variant="default"
            size="compact-sm"
            ml="auto"
          >
            {t("billingCta")}
          </Button>
        </Group>
        <Text c="dimmed" size="sm">
          {store.slug}
          {store.domain ? ` · ${store.domain}` : ""}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {t("users")}
          </Text>
          <Title order={3}>{store.userCount}</Title>
        </Paper>
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {t("categories")}
          </Text>
          <Title order={3}>{store.categoryCount}</Title>
        </Paper>
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {t("products")}
          </Text>
          <Title order={3}>{store.productCount}</Title>
        </Paper>
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {t("orders")}
          </Text>
          <Title order={3}>{store.orderCount}</Title>
        </Paper>
      </SimpleGrid>

      <Paper withBorder p="lg" radius="md">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Field
            label={t("owner")}
            value={store.owner?.email ?? t("noOwner")}
          />
          <Field
            label={t("subdomain")}
            value={store.slug}
          />
          <Field
            label={t("customDomain")}
            value={store.domain ?? t("none")}
          />
          <Field
            label={t("domainStatus")}
            value={tPlatform(`domainStatus.${store.domainStatus}`)}
          />
          <Field
            label={t("created")}
            value={format.dateTime(store.createdAt, { dateStyle: "medium" })}
          />
        </SimpleGrid>
      </Paper>

      <StoreControls
        store={{
          id: store.id,
          name: store.name,
          status: store.status,
          plan: store.plan,
          ownerEmail: store.owner?.email ?? null,
        }}
      />
    </Stack>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text>{value}</Text>
    </div>
  );
}

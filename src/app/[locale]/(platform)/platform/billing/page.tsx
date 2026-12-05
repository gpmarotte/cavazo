import {
  Badge,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title,
} from "@mantine/core";
import { getFormatter, getTranslations } from "next-intl/server";

import type { StoreStatus, SubscriptionStatus } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { getBillingOverview } from "@/lib/platform";

const STORE_STATUS_COLORS: Record<StoreStatus, string> = {
  ACTIVE: "green",
  TRIAL: "yellow",
  PAST_DUE: "orange",
  SUSPENDED: "red",
};

const SUBSCRIPTION_STATUS_COLORS: Record<SubscriptionStatus, string> = {
  INCOMPLETE: "gray",
  ACTIVE: "green",
  PAST_DUE: "orange",
  CANCELED: "red",
  TRIALING: "blue",
};

// Reads request-scoped session + store data.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/platform/billing">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("platformBilling") };
}

export default async function PlatformBillingPage() {
  const overview = await getBillingOverview();
  const t = await getTranslations("Billing.overview");
  const tStatus = await getTranslations("Billing.subscriptionStatus");
  const tStoreStatus = await getTranslations("Platform.status");
  const tPlan = await getTranslations("Platform.plan");
  const format = await getFormatter();

  const cards = [
    { label: t("active"), value: overview.active },
    { label: t("pastDue"), value: overview.pastDue },
    { label: t("canceled"), value: overview.canceled },
    { label: t("noSubscription"), value: overview.none },
    { label: t("proStores"), value: overview.proStores },
  ];

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>

      <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="md">
        {cards.map((card) => (
          <Card key={card.label} withBorder padding="lg" radius="md">
            <Text size="sm" c="dimmed">
              {card.label}
            </Text>
            <Title order={2}>{card.value}</Title>
          </Card>
        ))}
      </SimpleGrid>

      {overview.rows.length === 0 ? (
        <Text c="dimmed">{t("empty")}</Text>
      ) : (
        <TableScrollContainer minWidth={820}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>{t("colStore")}</TableTh>
                <TableTh>{t("colPlan")}</TableTh>
                <TableTh>{t("colStoreStatus")}</TableTh>
                <TableTh>{t("colSubscription")}</TableTh>
                <TableTh>{t("colPeriodEnd")}</TableTh>
                <TableTh />
              </TableTr>
            </TableThead>
            <TableTbody>
              {overview.rows.map((row) => (
                <TableTr key={row.id}>
                  <TableTd>
                    <Text fw={500}>{row.name}</Text>
                    <Text size="xs" c="dimmed">
                      {row.slug}
                    </Text>
                  </TableTd>
                  <TableTd>
                    <Badge variant="light" tt="none">
                      {tPlan(row.plan)}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <Badge
                      color={STORE_STATUS_COLORS[row.storeStatus]}
                      variant="light"
                      tt="none"
                    >
                      {tStoreStatus(row.storeStatus)}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    {row.subscriptionStatus ? (
                      <Badge
                        color={
                          SUBSCRIPTION_STATUS_COLORS[row.subscriptionStatus]
                        }
                        variant="light"
                        tt="none"
                      >
                        {tStatus(row.subscriptionStatus)}
                      </Badge>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {t("noSubscription")}
                      </Text>
                    )}
                  </TableTd>
                  <TableTd>
                    {row.currentPeriodEnd
                      ? format.dateTime(row.currentPeriodEnd, {
                          dateStyle: "medium",
                        })
                      : t("none")}
                  </TableTd>
                  <TableTd>
                    <Group justify="flex-end">
                      <Link href={`/platform/stores/${row.id}/billing`}>
                        {t("manage")}
                      </Link>
                    </Group>
                  </TableTd>
                </TableTr>
              ))}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      )}
    </Stack>
  );
}

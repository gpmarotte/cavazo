import {
  Button,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import adminClasses from "@/components/admin/admin.module.css";
import { getAdminDashboardSummary } from "@/lib/admin";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminDashboard") };
}

// Reads the session at render time, so it can't be prerendered into the static
// shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

export default async function AdminDashboardPage() {
  await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const t = await getTranslations("AdminDashboard");
  const format = await getFormatter();

  const {
    totalProducts,
    activeProducts,
    pendingOrders,
    oldestPendingAt,
    lowStockCount,
    lowStockProduct,
    draftCount,
    lastEditedAt,
  } = await getAdminDashboardSummary();

  const base = `/${locale}/admin`;
  const date = (value: Date) =>
    format.dateTime(value, { dateStyle: "medium" });

  const ordersMeta =
    pendingOrders > 0 && oldestPendingAt
      ? t("oldestPending", { date: date(oldestPendingAt) })
      : t("noPendingOrders");

  const stockMeta =
    lowStockCount > 0 && lowStockProduct
      ? t("lowStockItem", {
          name: lowStockProduct.name,
          count: lowStockProduct.stock,
        })
      : t("allStocked");

  const draftsMeta =
    draftCount > 0 && lastEditedAt
      ? t("lastEdited", { date: date(lastEditedAt) })
      : t("noDrafts");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text mt={4} className={adminClasses.muted}>
          {t("subtitle")}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Card
          component="a"
          href={`${base}/orders?status=PENDING`}
          withBorder
          padding="lg"
          radius="md"
          className={adminClasses.statCard}
        >
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <div>
              <Text size="sm" className={adminClasses.muted}>
                {t("pendingOrders")}
              </Text>
              <Text className={adminClasses.statValue}>{pendingOrders}</Text>
              <Text size="sm" mt={4} className={adminClasses.muted}>
                {ordersMeta}
              </Text>
            </div>
            <IconArrowUpRight size={18} className={adminClasses.statIcon} />
          </Group>
        </Card>

        <Card
          component="a"
          href={`${base}/products?stock=low`}
          withBorder
          padding="lg"
          radius="md"
          className={adminClasses.statCard}
        >
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <div>
              <Text size="sm" className={adminClasses.muted}>
                {t("lowStock")}
              </Text>
              <Text className={adminClasses.statValue}>{lowStockCount}</Text>
              <Text size="sm" mt={4} className={adminClasses.muted}>
                {stockMeta}
              </Text>
            </div>
            <IconArrowUpRight size={18} className={adminClasses.statIcon} />
          </Group>
        </Card>

        <Card
          component="a"
          href={`${base}/products?published=false`}
          withBorder
          padding="lg"
          radius="md"
          className={adminClasses.statCard}
        >
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <div>
              <Text size="sm" className={adminClasses.muted}>
                {t("drafts")}
              </Text>
              <Text className={adminClasses.statValue}>{draftCount}</Text>
              <Text size="sm" mt={4} className={adminClasses.muted}>
                {draftsMeta}
              </Text>
            </div>
            <IconArrowUpRight size={18} className={adminClasses.statIcon} />
          </Group>
        </Card>
      </SimpleGrid>

      <Group>
        <Button
          component="a"
          href={`${base}/orders?status=PENDING`}
          radius="md"
          rightSection={<IconArrowRight size={16} />}
        >
          {t("reviewOrders")}
        </Button>
        <Button
          component="a"
          href={`${base}/products/new`}
          variant="default"
          radius="md"
        >
          {t("newProduct")}
        </Button>
      </Group>

      <Text size="sm" className={adminClasses.muted}>
        {t("catalogSummary", {
          products: totalProducts,
          active: activeProducts,
        })}
      </Text>
    </Stack>
  );
}

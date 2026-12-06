import {
  Badge,
  Button,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { formatPrice, ORDER_STATUS_COLORS } from "@/lib/format";
import { getUserOrders } from "@/lib/orders";
import { requireAuth } from "@/lib/roles";
import { getStoreCurrency } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/[locale]/orders">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("orders") };
}

// Reads the session at render time, so it can't be prerendered into the static
// shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

export default async function OrdersPage() {
  const user = await requireAuth();
  const orders = await getUserOrders(user.id);
  const locale = await getLocale();
  const currency = await getStoreCurrency();
  const t = await getTranslations("Orders");
  const tStatus = await getTranslations("OrderStatus");
  const format = await getFormatter();

  return (
    <div>
      <Container size="lg" py={40}>
        <Stack gap="lg">
          <Title order={1}>{t("title")}</Title>

          {orders.length === 0 ? (
            <Stack gap="sm" align="flex-start">
              <Text c="dimmed">{t("empty")}</Text>
              <Button component="a" href={`/${locale}/catalog`} radius="md">
                {t("browseCatalog")}
              </Button>
            </Stack>
          ) : (
            orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <Paper withBorder p="md" radius="md">
                  <Group justify="space-between" align="center">
                    <Stack gap={2}>
                      <Text fw={600}>
                        {t("orderNumber", { id: order.id.slice(-6).toUpperCase() })}
                      </Text>
                      <Text size="sm" c="dimmed">
                        {format.dateTime(order.createdAt, { dateStyle: "medium" })} ·{" "}
                        {t("itemCount", { count: order.itemCount })}
                      </Text>
                    </Stack>
                    <Group gap="sm">
                      <Text fw={700}>
                        {formatPrice(order.total, locale, currency)}
                      </Text>
                      <Badge
                        color={ORDER_STATUS_COLORS[order.status]}
                        variant="light"
                        tt="none"
                      >
                        {tStatus(order.status)}
                      </Badge>
                    </Group>
                  </Group>
                </Paper>
              </Link>
            ))
          )}
        </Stack>
      </Container>
    </div>
  );
}

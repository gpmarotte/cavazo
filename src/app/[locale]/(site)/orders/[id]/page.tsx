import { notFound } from "next/navigation";
import {
  Badge,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { formatPrice, ORDER_STATUS_COLORS } from "@/lib/format";
import { getOrderForUser } from "@/lib/orders";
import { requireAuth } from "@/lib/roles";
import { getStoreCurrency } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/[locale]/orders/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("order") };
}

// Reads the session at render time — see the orders list page for why.
export const instant = false;

export default async function OrderDetailPage(props: PageProps<"/[locale]/orders/[id]">) {
  const user = await requireAuth();
  const { id } = await props.params;
  const order = await getOrderForUser(user.id, id);

  if (!order) {
    notFound();
  }

  const locale = await getLocale();
  const currency = await getStoreCurrency();
  const t = await getTranslations("Order");
  const tOrders = await getTranslations("Orders");
  const tStatus = await getTranslations("OrderStatus");
  const format = await getFormatter();

  return (
    <div>
      <Container size="lg" py={40}>
        <Stack gap="lg">
          <div>
            <Link href="/orders" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" c="dimmed">
                {t("backToOrders")}
              </Text>
            </Link>

            <Group justify="space-between" align="center" wrap="wrap" gap="md" mt={12}>
              <Group gap="xs">
                <Title order={1}>
                  {tOrders("orderNumber", { id: order.id.slice(-6).toUpperCase() })}
                </Title>
                <Badge
                  color={ORDER_STATUS_COLORS[order.status]}
                  variant="light"
                  tt="none"
                >
                  {tStatus(order.status)}
                </Badge>
              </Group>
              <Button
                component="a"
                href={`/api/orders/${order.id}/pdf?locale=${locale}`}
                variant="default"
                radius="md"
                leftSection={<IconDownload size={16} />}
              >
                {t("downloadDeliveryNote")}
              </Button>
            </Group>

            <Text c="dimmed" size="sm" mt={4}>
              {t("placed", {
                date: format.dateTime(order.createdAt, { dateStyle: "medium" }),
              })}
            </Text>
          </div>

          <Paper withBorder p="md" radius="md">
            <Stack gap="sm">
              {order.items.map((item) => (
                <Group key={item.productId} justify="space-between" wrap="nowrap">
                  <Text>
                    {item.qty} × {item.name}
                  </Text>
                  <Text c="dimmed" style={{ whiteSpace: "nowrap" }}>
                    {formatPrice(item.unitPrice, locale, currency)}
                  </Text>
                </Group>
              ))}

              <Divider />

              <Group justify="space-between">
                <Text fw={600}>{t("total")}</Text>
                <Text fw={700} size="lg">
                  {formatPrice(order.total, locale, currency)}
                </Text>
              </Group>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </div>
  );
}

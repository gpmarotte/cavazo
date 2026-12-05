import { notFound } from "next/navigation";
import {
  Badge,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { DeleteOrderButton } from "@/components/admin/DeleteOrderButton";
import { OrderStatusControl } from "@/components/admin/OrderStatusControl";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { formatPrice, ORDER_STATUS_COLORS } from "@/lib/format";
import { getAdminOrder } from "@/lib/orders";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/orders/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminOrder") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminOrderDetailPage(
  props: PageProps<"/[locale]/admin/orders/[id]">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;
  const order = await getAdminOrder(id);

  if (!order) {
    notFound();
  }

  const locale = await getLocale();
  const t = await getTranslations("AdminOrder");
  const tOrders = await getTranslations("Orders");
  const tStatus = await getTranslations("OrderStatus");
  const tDetail = await getTranslations("Order");
  const format = await getFormatter();
  const date = format.dateTime(order.createdAt, { dateStyle: "medium" });

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Link href="/admin/orders" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" className={adminClasses.muted}>
            {t("backToOrders")}
          </Text>
        </Link>

        <Group gap="xs" mt={12}>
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

        <Text className={adminClasses.muted} size="sm" mt={4}>
          {order.user.name ? `${order.user.name} — ` : ""}
          {t("customer", { email: order.user.email, date })}
        </Text>
      </div>

      <Paper withBorder p="md" radius="md">
        <Stack gap="sm">
          {order.items.map((item) => (
            <Group key={item.productId} justify="space-between" wrap="nowrap">
              <Text>
                {item.qty} × {item.name}
              </Text>
              <Text className={adminClasses.muted} style={{ whiteSpace: "nowrap" }}>
                {formatPrice(item.unitPrice, locale)}
              </Text>
            </Group>
          ))}

          <Divider />

          <Group justify="space-between">
            <Text fw={600}>{tDetail("total")}</Text>
            <Text fw={700} size="lg">
              {formatPrice(order.total, locale)}
            </Text>
          </Group>
        </Stack>
      </Paper>

      <div>
        <Text size="sm" className={adminClasses.muted} mb="xs">
          {t("updateStatus")}
        </Text>
        <OrderStatusControl orderId={order.id} currentStatus={order.status} />
      </div>

      <Paper withBorder p="md" radius="md" style={{ borderColor: "var(--mantine-color-red-6)" }}>
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <div>
            <Title order={2} size="h5" c="red">
              {t("dangerTitle")}
            </Title>
            <Text size="sm" className={adminClasses.muted}>
              {t("dangerDescription")}
            </Text>
          </div>
          <DeleteOrderButton
            orderId={order.id}
            orderNumber={order.id.slice(-6).toUpperCase()}
          />
        </Group>
      </Paper>
    </Stack>
  );
}

import Link from "next/link";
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

import { OrderStatusControl } from "@/components/admin/OrderStatusControl";
import {
  formatPrice,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "@/lib/format";
import { getAdminOrder } from "@/lib/orders";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Order — Cavazo Admin",
};

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminOrderDetailPage(
  props: PageProps<"/admin/orders/[id]">
) {
  await requireRole("ADMIN");
  const { id } = await props.params;
  const order = await getAdminOrder(id);

  if (!order) {
    notFound();
  }

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Link href="/admin/orders" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" c="dimmed">
            ← Back to orders
          </Text>
        </Link>

        <Group gap="xs" mt={12}>
          <Title order={1}>Order #{order.id.slice(-6).toUpperCase()}</Title>
          <Badge
            color={ORDER_STATUS_COLORS[order.status]}
            variant="light"
            tt="none"
          >
            {ORDER_STATUS_LABELS[order.status]}
          </Badge>
        </Group>

        <Text c="dimmed" size="sm" mt={4}>
          {order.user.name ? `${order.user.name} — ` : ""}
          {order.user.email} · Placed {order.createdAt.toLocaleDateString()}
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
                {formatPrice(item.unitPrice)}
              </Text>
            </Group>
          ))}

          <Divider />

          <Group justify="space-between">
            <Text fw={600}>Total</Text>
            <Text fw={700} size="lg">
              {formatPrice(order.total)}
            </Text>
          </Group>
        </Stack>
      </Paper>

      <div>
        <Text size="sm" c="dimmed" mb="xs">
          Update status
        </Text>
        <OrderStatusControl orderId={order.id} currentStatus={order.status} />
      </div>
    </Stack>
  );
}

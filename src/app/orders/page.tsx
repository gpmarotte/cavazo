import Link from "next/link";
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

import { SiteHeader } from "@/components/SiteHeader";
import {
  formatPrice,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "@/lib/format";
import { getUserOrders } from "@/lib/orders";
import { requireAuth } from "@/lib/roles";

export const metadata = {
  title: "Orders — Cavazo",
};

// Reads the session at render time, so it can't be prerendered into the static
// shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

export default async function OrdersPage() {
  const session = await requireAuth();
  const orders = await getUserOrders(session.userId);

  return (
    <div>
      <SiteHeader />
      <Container size="lg" py={40}>
        <Stack gap="lg">
          <Title order={1}>Your orders</Title>

          {orders.length === 0 ? (
            <Stack gap="sm" align="flex-start">
              <Text c="dimmed">You haven&apos;t placed any orders yet.</Text>
              <Button component="a" href="/catalog" radius="md">
                Browse catalog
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
                      <Text fw={600}>Order #{order.id.slice(-6).toUpperCase()}</Text>
                      <Text size="sm" c="dimmed">
                        {order.createdAt.toLocaleDateString()} · {order.itemCount}{" "}
                        {order.itemCount === 1 ? "item" : "items"}
                      </Text>
                    </Stack>
                    <Group gap="sm">
                      <Text fw={700}>{formatPrice(order.total)}</Text>
                      <Badge
                        color={ORDER_STATUS_COLORS[order.status]}
                        variant="light"
                        tt="none"
                      >
                        {ORDER_STATUS_LABELS[order.status]}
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

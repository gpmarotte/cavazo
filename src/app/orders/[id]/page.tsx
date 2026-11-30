import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Container,
  Divider,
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
import { getOrderForUser } from "@/lib/orders";
import { requireAuth } from "@/lib/roles";

export const metadata = {
  title: "Order — Cavazo",
};

// Reads the session at render time — see the orders list page for why.
export const instant = false;

export default async function OrderDetailPage(props: PageProps<"/orders/[id]">) {
  const session = await requireAuth();
  const { id } = await props.params;
  const order = await getOrderForUser(session.userId, id);

  if (!order) {
    notFound();
  }

  return (
    <div>
      <SiteHeader />
      <Container size="lg" py={40}>
        <Stack gap="lg">
          <div>
            <Link href="/orders" style={{ textDecoration: "none" }}>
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
              Placed {order.createdAt.toLocaleDateString()}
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
        </Stack>
      </Container>
    </div>
  );
}

import Link from "next/link";
import {
  Badge,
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

import {
  formatPrice,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "@/lib/format";
import { getAllOrders } from "@/lib/orders";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Orders — Cavazo Admin",
};

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminOrdersPage() {
  await requireRole("ADMIN");
  const orders = await getAllOrders();

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>Orders</Title>
        <Text c="dimmed">All purchase orders across customers.</Text>
      </div>

      {orders.length === 0 ? (
        <Text c="dimmed">No orders yet.</Text>
      ) : (
        <TableScrollContainer minWidth={720}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>Order</TableTh>
                <TableTh>Customer</TableTh>
                <TableTh>Items</TableTh>
                <TableTh>Total</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Date</TableTh>
              </TableTr>
            </TableThead>
            <TableTbody>
              {orders.map((order) => (
                <TableTr key={order.id}>
                  <TableTd>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      <Text component="span" fw={600}>
                        #{order.id.slice(-6).toUpperCase()}
                      </Text>
                    </Link>
                  </TableTd>
                  <TableTd>{order.user.email}</TableTd>
                  <TableTd>{order.itemCount}</TableTd>
                  <TableTd>{formatPrice(order.total)}</TableTd>
                  <TableTd>
                    <Badge
                      color={ORDER_STATUS_COLORS[order.status]}
                      variant="light"
                      tt="none"
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                  </TableTd>
                  <TableTd>{order.createdAt.toLocaleDateString()}</TableTd>
                </TableTr>
              ))}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      )}
    </Stack>
  );
}

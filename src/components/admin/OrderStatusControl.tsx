"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";

import type { OrderStatus } from "@/generated/prisma/enums";
import { updateOrderStatus } from "@/lib/order-actions";

const STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirm" },
  { value: "FULFILLED", label: "Fulfil" },
  { value: "CANCELLED", label: "Cancel" },
];

/**
 * One-click status transitions for an order (admin only). The current status is
 * highlighted; clicking another status persists it and refreshes the route.
 */
export function OrderStatusControl({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<OrderStatus | null>(null);

  const handle = async (status: OrderStatus) => {
    setPending(status);
    const result = await updateOrderStatus(orderId, status);
    setPending(null);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: "Status updated",
        message: `Order is now ${status.toLowerCase()}.`,
      });
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: "Update failed",
        message: result.error,
      });
    }
  };

  return (
    <Group gap="xs">
      {STATUSES.map(({ value, label }) => (
        <Button
          key={value}
          variant={value === currentStatus ? "filled" : "default"}
          size="xs"
          radius="md"
          loading={pending === value}
          onClick={() => handle(value)}
        >
          {label}
        </Button>
      ))}
    </Group>
  );
}

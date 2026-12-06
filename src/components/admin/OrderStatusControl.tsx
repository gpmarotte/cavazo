"use client";

import { useState } from "react";
import { Button, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useLocale, useTranslations } from "next-intl";

import type { OrderStatus } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import { updateOrderStatus } from "@/lib/order-actions";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "FULFILLED", "CANCELLED"];

/**
 * One-click status transitions for an order (admin only). The current status is
 * highlighted; clicking another status persists it and refreshes the route.
 * Fulfilled orders are final, so every other status is disabled.
 */
export function OrderStatusControl({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("OrderStatusControl");
  const tErrors = useTranslations("Errors");
  const tStatus = useTranslations("OrderStatus");
  const [pending, setPending] = useState<OrderStatus | null>(null);

  const handle = async (status: OrderStatus) => {
    setPending(status);
    const result = await updateOrderStatus(orderId, status, locale);
    setPending(null);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("updatedTitle"),
        message: t("updatedMessage", { status: tStatus(status).toLowerCase() }),
      });
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: t("updateFailedTitle"),
        message: tErrors(result.error, result.values),
      });
    }
  };

  return (
    <Group gap="xs">
      {STATUSES.map((value) => (
        <Button
          key={value}
          variant={value === currentStatus ? "filled" : "default"}
          size="xs"
          radius="md"
          loading={pending === value}
          disabled={currentStatus === "FULFILLED" && value !== "FULFILLED"}
          onClick={() => handle(value)}
        >
          {t(value)}
        </Button>
      ))}
    </Group>
  );
}

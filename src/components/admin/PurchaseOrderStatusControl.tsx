"use client";

import { useState } from "react";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";

import type { SupplierOrderStatus } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import { updatePurchaseOrderStatus } from "@/lib/supplier-order-actions";

/**
 * Status transitions for a supplier purchase order. Receiving is final and
 * increments stock on the server; cancelled and received orders are locked.
 */
export function PurchaseOrderStatusControl({
  orderId,
  status,
}: {
  orderId: string;
  status: SupplierOrderStatus;
}) {
  const router = useRouter();
  const t = useTranslations("PurchaseOrderStatusControl");
  const tErrors = useTranslations("Errors");
  const [pending, setPending] = useState<SupplierOrderStatus | null>(null);

  const handle = async (target: SupplierOrderStatus) => {
    setPending(target);
    const result = await updatePurchaseOrderStatus(orderId, target);
    setPending(null);

    if (!result.ok) {
      notifications.show({
        color: "red",
        title: t("updateFailedTitle"),
        message: tErrors(result.error, result.values),
      });
      return;
    }

    const message =
      target === "ORDERED"
        ? t("orderedMessage")
        : target === "RECEIVED"
          ? t("receivedMessage")
          : t("cancelledMessage");

    notifications.show({
      color: target === "CANCELLED" ? "red" : "green",
      title: t("updatedTitle"),
      message,
    });
    router.refresh();
  };

  if (status === "RECEIVED") {
    return (
      <Text size="sm" c="dimmed">
        {t("receivedNotice")}
      </Text>
    );
  }

  if (status === "CANCELLED") {
    return (
      <Text size="sm" c="dimmed">
        {t("cancelledNotice")}
      </Text>
    );
  }

  return (
    <Group gap="sm">
      {status === "DRAFT" ? (
        <Button
          size="sm"
          radius="md"
          loading={pending === "ORDERED"}
          onClick={() => handle("ORDERED")}
        >
          {t("markOrdered")}
        </Button>
      ) : null}

      {status === "ORDERED" ? (
        <Button
          size="sm"
          radius="md"
          loading={pending === "RECEIVED"}
          onClick={() => handle("RECEIVED")}
        >
          {t("markReceived")}
        </Button>
      ) : null}

      <Button
        size="sm"
        radius="md"
        variant="subtle"
        color="red"
        loading={pending === "CANCELLED"}
        onClick={() => handle("CANCELLED")}
      >
        {t("cancelOrder")}
      </Button>

      {status === "ORDERED" ? (
        <Text size="sm" c="dimmed">
          {t("receiveHint")}
        </Text>
      ) : null}

      {status === "DRAFT" ? (
        <Text size="sm" c="dimmed">
          {t("orderHint")}
        </Text>
      ) : null}
    </Group>
  );
}

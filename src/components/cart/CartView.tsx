"use client";

import { useState } from "react";
import {
  ActionIcon,
  Button,
  Group,
  NumberInput,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { formatCents, formatPrice, priceToCents } from "@/lib/format";
import { createOrder } from "@/lib/order-actions";

import { useCart } from "./CartProvider";

/**
 * Cart page contents. Lists the current cart, allows adjusting quantities, and
 * places a purchase order (converting the client-side cart into a persisted
 * `PurchaseOrder`) on checkout.
 */
export function CartView({ currency }: { currency: string }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Cart");
  const tErrors = useTranslations("Errors");
  const { items, itemCount, subtotal, setQty, removeItem, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);

  const handleCheckout = async () => {
    setSubmitting(true);
    const result = await createOrder(
      items.map((item) => ({ productId: item.productId, qty: item.qty })),
      locale
    );
    setSubmitting(false);

    if (result.ok) {
      clear();
      notifications.show({
        color: "green",
        title: t("orderPlacedTitle"),
        message: t("orderPlacedMessage"),
      });
      router.push(`/orders/${result.orderId}`);
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: t("orderFailedTitle"),
        message: tErrors(result.error),
      });
    }
  };

  if (items.length === 0) {
    return (
      <Stack gap="md" align="center" py={40}>
        <Title order={2}>{t("emptyTitle")}</Title>
        <Text c="dimmed">{t("emptyText")}</Text>
        <Button component="a" href={`/${locale}/catalog`} radius="md">
          {t("browseCatalog")}
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <Title order={1}>{t("title")}</Title>

      <Stack gap="sm">
        {items.map((item) => (
          <Paper key={item.productId} withBorder p="md" radius="md">
            <Group justify="space-between" align="center" wrap="nowrap">
              <Stack gap={2} style={{ flex: 1 }}>
                <Text fw={600}>{item.name}</Text>
                <Text size="sm" c="dimmed">
                  {t("eachPrice", {
                    price: formatPrice(item.unitPrice, locale, currency),
                  })}
                </Text>
              </Stack>

              <NumberInput
                value={item.qty}
                onChange={(value) =>
                  setQty(
                    item.productId,
                    Math.max(1, Math.floor(Number(value) || 1))
                  )
                }
                min={1}
                w={80}
                clampBehavior="strict"
                aria-label={t("quantityFor", { name: item.name })}
              />

              <Text fw={600} w={90} ta="right">
                {formatCents(
                  priceToCents(item.unitPrice) * item.qty,
                  locale,
                  currency
                )}
              </Text>

              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => removeItem(item.productId)}
                aria-label={t("removeItem", { name: item.name })}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
          </Paper>
        ))}
      </Stack>

      <Paper withBorder p="lg" radius="md">
        <Group justify="space-between" align="center">
          <div>
            <Text size="sm" c="dimmed">
              {t("subtotal", { count: itemCount })}
            </Text>
            <Text fw={700} size="xl">
              {formatPrice(subtotal, locale, currency)}
            </Text>
          </div>
          <Button size="md" radius="md" onClick={handleCheckout} loading={submitting}>
            {t("placeOrder")}
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}

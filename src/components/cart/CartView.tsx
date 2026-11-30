"use client";

import { useRouter } from "next/navigation";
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

import { formatPrice } from "@/lib/format";
import { createOrder } from "@/lib/order-actions";

import { useCart } from "./CartProvider";

/**
 * Cart page contents. Lists the current cart, allows adjusting quantities, and
 * places a purchase order (converting the client-side cart into a persisted
 * `PurchaseOrder`) on checkout.
 */
export function CartView() {
  const router = useRouter();
  const { items, itemCount, subtotal, setQty, removeItem, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);

  const handleCheckout = async () => {
    setSubmitting(true);
    const result = await createOrder(
      items.map((item) => ({ productId: item.productId, qty: item.qty }))
    );
    setSubmitting(false);

    if (result.ok) {
      clear();
      notifications.show({
        color: "green",
        title: "Order placed",
        message: "Your purchase order was created.",
      });
      router.push(`/orders/${result.orderId}`);
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: "Could not place order",
        message: result.error,
      });
    }
  };

  if (items.length === 0) {
    return (
      <Stack gap="md" align="center" py={40}>
        <Title order={2}>Your cart is empty</Title>
        <Text c="dimmed">Browse the catalog to add some products.</Text>
        <Button component="a" href="/catalog" radius="md">
          Browse catalog
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <Title order={1}>Cart</Title>

      <Stack gap="sm">
        {items.map((item) => (
          <Paper key={item.productId} withBorder p="md" radius="md">
            <Group justify="space-between" align="center" wrap="nowrap">
              <Stack gap={2} style={{ flex: 1 }}>
                <Text fw={600}>{item.name}</Text>
                <Text size="sm" c="dimmed">
                  {formatPrice(item.unitPrice)} each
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
                aria-label={`Quantity for ${item.name}`}
              />

              <Text fw={600} w={90} ta="right">
                {formatPrice((Number(item.unitPrice) * item.qty).toFixed(2))}
              </Text>

              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => removeItem(item.productId)}
                aria-label={`Remove ${item.name}`}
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
              Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
            </Text>
            <Text fw={700} size="xl">
              {formatPrice(subtotal)}
            </Text>
          </div>
          <Button size="md" radius="md" onClick={handleCheckout} loading={submitting}>
            Place order
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}

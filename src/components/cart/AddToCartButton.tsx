"use client";

import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";

import { useCart } from "./CartProvider";

/**
 * Compact "Add" button used on product cards. Adds one unit to the cart.
 */
export function AddToCartButton({
  productId,
  name,
  unitPrice,
}: {
  productId: string;
  name: string;
  unitPrice: string;
}) {
  const { addItem } = useCart();

  const handleAdd = () => {
    addItem({ productId, name, unitPrice });
    notifications.show({
      color: "green",
      title: "Added to cart",
      message: name,
    });
  };

  return (
    <Button
      size="xs"
      variant="light"
      radius="md"
      onClick={handleAdd}
      leftSection={<IconPlus size={14} />}
    >
      Add
    </Button>
  );
}

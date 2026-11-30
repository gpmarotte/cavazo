"use client";

import { useState } from "react";
import { Button, Group, NumberInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconShoppingCart } from "@tabler/icons-react";

import { useCart } from "./CartProvider";

/**
 * Quantity stepper + "Add to cart" button used on the product detail page.
 * Disables itself when the product is out of stock.
 */
export function AddToCartControl({
  productId,
  name,
  unitPrice,
  stock,
}: {
  productId: string;
  name: string;
  unitPrice: string;
  stock: number;
}) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const outOfStock = stock <= 0;

  const handleAdd = () => {
    addItem({ productId, name, unitPrice }, qty);
    notifications.show({
      color: "green",
      title: "Added to cart",
      message: `${qty} × ${name}`,
    });
  };

  return (
    <Group gap="sm" align="flex-end">
      <NumberInput
        label="Quantity"
        value={qty}
        onChange={(value) =>
          setQty(Math.max(1, Math.floor(Number(value) || 1)))
        }
        min={1}
        max={stock > 0 ? stock : undefined}
        w={100}
        disabled={outOfStock}
        clampBehavior="strict"
      />
      <Button
        onClick={handleAdd}
        leftSection={<IconShoppingCart size={16} />}
        disabled={outOfStock}
      >
        {outOfStock ? "Out of stock" : "Add to cart"}
      </Button>
    </Group>
  );
}

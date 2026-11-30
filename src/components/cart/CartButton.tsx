"use client";

import { ActionIcon, Indicator } from "@mantine/core";
import { IconShoppingCart } from "@tabler/icons-react";

import { useCart } from "./CartProvider";

/**
 * Header cart link with a live item-count badge. Uses an anchor (not a client
 * `<Link>`) to keep the markup valid and match the rest of the header nav.
 */
export function CartButton() {
  const { itemCount } = useCart();

  return (
    <Indicator
      label={itemCount}
      size={18}
      offset={4}
      color="wine"
      disabled={itemCount === 0}
      zIndex={1}
    >
      <ActionIcon
        component="a"
        href="/cart"
        variant="default"
        size="lg"
        radius="md"
        aria-label="Cart"
      >
        <IconShoppingCart size={18} stroke={1.5} />
      </ActionIcon>
    </Indicator>
  );
}

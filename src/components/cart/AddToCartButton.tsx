"use client";

import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useCart } from "./CartProvider";

/**
 * Compact "Add" button used in catalog ledger rows. Adds one unit to the cart
 * and disables itself when the product is out of stock.
 */
export function AddToCartButton({
  productId,
  name,
  unitPrice,
  disabled = false,
}: {
  productId: string;
  name: string;
  unitPrice: string;
  disabled?: boolean;
}) {
  const t = useTranslations();
  const { addItem } = useCart();

  const handleAdd = () => {
    addItem({ productId, name, unitPrice });
    notifications.show({
      color: "green",
      title: t("Cart.addedTitle"),
      message: name,
    });
  };

  return (
    <Button
      size="sm"
      variant="light"
      radius="md"
      onClick={handleAdd}
      disabled={disabled}
      aria-label={t("CatalogRow.addToCart", { name })}
      leftSection={<IconPlus size={14} />}
    >
      {t("CatalogRow.add")}
    </Button>
  );
}

import { Box, Group, Text, Title } from "@mantine/core";
import { IconArrowUpRight } from "@tabler/icons-react";
import { getTranslations } from "next-intl/server";

import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { Link } from "@/i18n/navigation";
import type { CatalogProduct } from "@/lib/catalog";
import { formatPrice, getAttributeString } from "@/lib/format";

import { ProductThumb } from "./ProductThumb";
import classes from "./CatalogRow.module.css";

/** A single wine-list row in the public catalog. */
export async function CatalogRow({
  product,
  locale,
  currency,
}: {
  product: CatalogProduct;
  locale: string;
  currency: string;
}) {
  const t = await getTranslations("CatalogRow");
  const vintage =
    getAttributeString(product.attributes, "vintage") ??
    t("vintageFallback");
  const varietal = getAttributeString(product.attributes, "varietal");
  const meta = [product.producer, product.region].filter(Boolean).join(" · ");
  const details = [varietal, product.bottleSize]
    .filter(Boolean)
    .join(" · ");
  const note = product.tastingNotes ?? product.description;
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 3;

  return (
    <li className={classes.row}>
      <Text className={classes.vintage} c="wine" fw={700}>
        {vintage}
      </Text>

      <div className={classes.body}>
        <Group gap="md" wrap="nowrap" align="flex-start">
          <ProductThumb imageUrl={product.imageUrl} />
          <div className={classes.rowText}>
            <Group gap="sm" wrap="wrap">
              <Title order={3} fz="lg" className={classes.name}>
                <Link
                  href={`/catalog/${product.id}`}
                  className={classes.nameLink}
                >
                  {product.name}
                </Link>
              </Title>
              <Text size="xs" className={classes.muted}>
                {product.category.name}
              </Text>
            </Group>

            {meta ? (
              <Text size="sm" className={classes.muted}>
                {meta}
              </Text>
            ) : null}

            {details ? (
              <Text size="sm" className={classes.muted}>
                {details}
              </Text>
            ) : null}

            {note ? (
              <Text size="sm" className={classes.muted} lineClamp={2}>
                {note}
              </Text>
            ) : null}

            {outOfStock || lowStock ? (
              <Group gap={6} wrap="nowrap" mt={2}>
                <Box
                  w={6}
                  h={6}
                  bg={outOfStock ? "red" : "orange"}
                  style={{ borderRadius: "50%" }}
                  aria-hidden
                />
                <Text size="xs" fw={600}>
                  {outOfStock
                    ? t("outOfStock")
                    : t("lowStock", { count: product.stock })}
                </Text>
              </Group>
            ) : null}
          </div>
        </Group>
      </div>

      <div className={classes.aside}>
        <Text fw={700} className={classes.price}>
          {formatPrice(product.price, locale, currency)}
        </Text>
        <Group gap="sm" wrap="nowrap" align="center">
          <Box className={classes.addControl}>
            <AddToCartButton
              productId={product.id}
              name={product.name}
              unitPrice={product.price}
              disabled={outOfStock}
            />
          </Box>
          <IconArrowUpRight size={18} stroke={1.5} aria-hidden />
        </Group>
      </div>
    </li>
  );
}

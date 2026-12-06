"use client";

import { ActionIcon, Affix, Box, Indicator } from "@mantine/core";
import { IconShoppingCart } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { usePathname } from "@/i18n/navigation";

import classes from "./CartButton.module.css";
import { useCart } from "./CartProvider";

/**
 * Cart link with a live item-count badge. On phones it leaves the header and
 * becomes a floating action button pinned to the bottom of the viewport; from
 * the `sm` breakpoint up it renders inline in the header. Uses an anchor (not a
 * client `<Link>`) to keep the markup valid and match the rest of the header
 * nav.
 */
export function CartButton() {
  const { itemCount } = useCart();
  const locale = useLocale();
  const t = useTranslations("Header");
  const pathname = usePathname();
  const href = `/${locale}/cart`;

  return (
    <>
      <Box visibleFrom="sm">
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
            href={href}
            variant="default"
            size="lg"
            radius="md"
            aria-label={t("cart")}
          >
            <IconShoppingCart size={18} stroke={1.5} />
          </ActionIcon>
        </Indicator>
      </Box>

      {pathname === "/cart" ? null : (
        <Affix
          className={classes.floating}
          position={{
            bottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))",
            right: "1.25rem",
          }}
          zIndex={100}
        >
          <Indicator
            label={itemCount}
            size={20}
            offset={6}
            color="wine"
            disabled={itemCount === 0}
            zIndex={1}
          >
            <ActionIcon
              component="a"
              href={href}
              variant="filled"
              size={56}
              radius="xl"
              className={classes.floatingAction}
              aria-label={t("cart")}
            >
              <IconShoppingCart size={24} stroke={1.5} />
            </ActionIcon>
          </Indicator>
        </Affix>
      )}
    </>
  );
}

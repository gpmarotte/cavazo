"use client";

import { Button, Group, Paper, Stack } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

const items = [
  { href: "/admin", label: "navDashboard" },
  { href: "/admin/products", label: "navProducts" },
  { href: "/admin/categories", label: "navCategories" },
  { href: "/admin/suppliers", label: "navSuppliers" },
  { href: "/admin/orders", label: "navOrders" },
  { href: "/admin/purchases", label: "navPurchases" },
  { href: "/admin/users", label: "navUsers" },
  { href: "/admin/billing", label: "navBilling" },
  { href: "/admin/domains", label: "navDomains" },
  { href: "/admin/settings", label: "navSettings" },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface AdminNavProps {
  /**
   * `bar` is the desktop section navigation below the header. `drawer` is the
   * mobile menu list shown inside the header's hamburger drawer.
   */
  variant?: "bar" | "drawer";
}

/**
 * Admin section navigation. Anchors are styled as buttons so each item is a
 * single link — no button nested inside a link — and the current section is
 * exposed with `aria-current` for assistive technology.
 */
export function AdminNav({ variant = "bar" }: AdminNavProps) {
  const t = useTranslations("Admin");
  const tChrome = useTranslations("AdminChrome");
  const locale = useLocale();
  const pathname = usePathname();

  const links = items.map((item) => ({
    ...item,
    active: isActive(pathname, item.href),
  }));

  const storefrontLink = (
    <Button
      component="a"
      href={`/${locale}`}
      variant="subtle"
      size="sm"
      radius="md"
      tt="none"
      leftSection={<IconExternalLink size={16} />}
      fullWidth={variant === "drawer"}
      justify={variant === "drawer" ? "flex-start" : undefined}
      h={variant === "drawer" ? 44 : undefined}
    >
      {tChrome("viewStorefront")}
    </Button>
  );

  if (variant === "drawer") {
    return (
      <Stack gap={4}>
        {links.map((item) => (
          <Button
            key={item.href}
            component={Link}
            href={item.href}
            variant={item.active ? "filled" : "subtle"}
            size="sm"
            radius="md"
            tt="none"
            h={44}
            fullWidth
            justify="flex-start"
            aria-current={item.active ? "page" : undefined}
          >
            {t(item.label)}
          </Button>
        ))}
        {storefrontLink}
      </Stack>
    );
  }

  return (
    <Paper withBorder p="xs" radius="md" mb="xl" visibleFrom="sm">
      <Group component="nav" aria-label={t("navLabel")} gap={4} wrap="wrap">
        {links.map((item) => (
          <Button
            key={item.href}
            component={Link}
            href={item.href}
            variant={item.active ? "filled" : "subtle"}
            size="sm"
            radius="md"
            tt="none"
            h={36}
            aria-current={item.active ? "page" : undefined}
          >
            {t(item.label)}
          </Button>
        ))}
      </Group>
    </Paper>
  );
}

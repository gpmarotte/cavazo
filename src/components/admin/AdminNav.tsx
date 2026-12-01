"use client";

import { Button, Group, Paper } from "@mantine/core";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

const items = [
  { href: "/admin", label: "navDashboard" },
  { href: "/admin/products", label: "navProducts" },
  { href: "/admin/categories", label: "navCategories" },
  { href: "/admin/orders", label: "navOrders" },
] as const;

const disabled = ["navUsers"] as const;

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Admin navigation bar. Client component so it can highlight the active link
 * from the current pathname. Users is a placeholder for a future milestone.
 */
export function AdminNav() {
  const t = useTranslations("Admin");
  const pathname = usePathname();

  return (
    <Paper withBorder p="xs" radius="md" mb="xl">
      <Group gap="xs">
        {items.map((item) => (
          <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
            <Button
              variant={isActive(pathname, item.href) ? "filled" : "subtle"}
              size="sm"
              radius="md"
              tt="none"
            >
              {t(item.label)}
            </Button>
          </Link>
        ))}
        {disabled.map((label) => (
          <Button
            key={label}
            variant="subtle"
            size="sm"
            radius="md"
            tt="none"
            disabled
          >
            {t(label)}
          </Button>
        ))}
      </Group>
    </Paper>
  );
}

"use client";

import { Button, Group, Paper } from "@mantine/core";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

const items = [
  { href: "/platform", label: "navDashboard" },
  { href: "/platform/stores", label: "navStores" },
  { href: "/platform/billing", label: "navBilling" },
  { href: "/platform/settings", label: "navSettings" },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/platform") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PlatformNav() {
  const t = useTranslations("Platform");
  const pathname = usePathname();

  return (
    <Paper withBorder p="xs" radius="md" mb="xl">
      <Group component="nav" aria-label={t("navLabel")} gap={4} wrap="wrap">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Button
              key={item.href}
              component={Link}
              href={item.href}
              variant={active ? "filled" : "subtle"}
              size="sm"
              radius="md"
              tt="none"
              px={12}
              h={{ base: 44, sm: 36 }}
              aria-current={active ? "page" : undefined}
            >
              {t(item.label)}
            </Button>
          );
        })}
      </Group>
    </Paper>
  );
}

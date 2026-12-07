"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, Paper, Stack, Tooltip } from "@mantine/core";
import {
  IconBottle,
  IconCategory,
  IconChevronsLeft,
  IconChevronsRight,
  IconCreditCard,
  IconExternalLink,
  IconLayoutDashboard,
  IconPackage,
  IconReceipt2,
  IconSettings,
  IconTruckDelivery,
  IconUsers,
  IconWorld,
} from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

import classes from "./AdminNav.module.css";

const items = [
  { href: "/admin", label: "navDashboard", icon: IconLayoutDashboard },
  { href: "/admin/products", label: "navProducts", icon: IconBottle },
  { href: "/admin/categories", label: "navCategories", icon: IconCategory },
  { href: "/admin/suppliers", label: "navSuppliers", icon: IconTruckDelivery },
  { href: "/admin/orders", label: "navOrders", icon: IconReceipt2 },
  { href: "/admin/purchases", label: "navPurchases", icon: IconPackage },
  { href: "/admin/users", label: "navUsers", icon: IconUsers },
  { href: "/admin/billing", label: "navBilling", icon: IconCreditCard },
  { href: "/admin/domains", label: "navDomains", icon: IconWorld },
  { href: "/admin/settings", label: "navSettings", icon: IconSettings },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface AdminNavProps {
  /**
   * `bar` is the collapsible desktop sidebar. `drawer` is the mobile menu list
   * shown inside the header's hamburger drawer.
   */
  variant?: "bar" | "drawer";
}

/**
 * Admin section navigation. Desktop renders as a sticky, collapsible sidebar
 * with icons; the mobile drawer keeps the full labels. The current section is
 * exposed with `aria-current`.
 */
export function AdminNav({ variant = "bar" }: AdminNavProps) {
  const t = useTranslations("Admin");
  const tChrome = useTranslations("AdminChrome");
  const locale = useLocale();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const links = items.map((item) => ({
    ...item,
    active: isActive(pathname, item.href),
  }));

  if (variant === "drawer") {
    return (
      <Stack component="nav" aria-label={t("navLabel")} gap={4}>
        {links.map((item) => {
          const Icon = item.icon;
          return (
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
              leftSection={<Icon size={18} stroke={1.7} />}
              aria-current={item.active ? "page" : undefined}
            >
              {t(item.label)}
            </Button>
          );
        })}
        <Button
          component="a"
          href={`/${locale}`}
          variant="subtle"
          size="sm"
          radius="md"
          tt="none"
          h={44}
          fullWidth
          justify="flex-start"
          leftSection={<IconExternalLink size={18} stroke={1.7} />}
        >
          {tChrome("viewStorefront")}
        </Button>
      </Stack>
    );
  }

  return (
    <Paper
      component="nav"
      aria-label={t("navLabel")}
      withBorder
      p="xs"
      radius="md"
      visibleFrom="sm"
      className={`${classes.sidebar} ${collapsed ? classes.collapsed : ""}`}
    >
      <Group justify={collapsed ? "center" : "flex-end"} mb={4} px={4}>
        <Tooltip
          label={collapsed ? t("expandNav") : t("collapseNav")}
          position="right"
          withArrow
        >
          <ActionIcon
            variant="subtle"
            size="sm"
            radius="md"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t("expandNav") : t("collapseNav")}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <IconChevronsRight size={16} stroke={1.7} />
            ) : (
              <IconChevronsLeft size={16} stroke={1.7} />
            )}
          </ActionIcon>
        </Tooltip>
      </Group>

      <Stack gap={4}>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Tooltip
              key={item.href}
              label={t(item.label)}
              position="right"
              withArrow
              disabled={!collapsed}
            >
              <Button
                component={Link}
                href={item.href}
                variant={item.active ? "filled" : "subtle"}
                size="sm"
                radius="md"
                tt="none"
                h={38}
                fullWidth
                justify={collapsed ? "center" : "flex-start"}
                px={collapsed ? 0 : undefined}
                leftSection={<Icon size={18} stroke={1.7} />}
                aria-label={t(item.label)}
                aria-current={item.active ? "page" : undefined}
                className={classes.link}
              >
                {collapsed ? null : t(item.label)}
              </Button>
            </Tooltip>
          );
        })}
      </Stack>

      <div className={classes.footer}>
        <Tooltip
          label={tChrome("viewStorefront")}
          position="right"
          withArrow
          disabled={!collapsed}
        >
          <Button
            component="a"
            href={`/${locale}`}
            variant="subtle"
            size="sm"
            radius="md"
            tt="none"
            h={38}
            fullWidth
            justify={collapsed ? "center" : "flex-start"}
            px={collapsed ? 0 : undefined}
            leftSection={<IconExternalLink size={16} stroke={1.7} />}
            aria-label={tChrome("viewStorefront")}
            className={classes.link}
          >
            {collapsed ? null : tChrome("viewStorefront")}
          </Button>
        </Tooltip>
      </div>
    </Paper>
  );
}

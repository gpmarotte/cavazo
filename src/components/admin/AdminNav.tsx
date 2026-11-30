"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, Button, Group, Paper } from "@mantine/core";

import { logout } from "@/lib/actions";

const items = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
];

const disabled = ["Users"];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Admin navigation bar. Client component so it can highlight the active link
 * from the current pathname. Users is a placeholder for a future milestone.
 */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <Paper withBorder p="xs" radius="md" mb="xl">
      <Group justify="space-between" align="center">
        <Group gap="xs">
          {items.map((item) => (
            <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
              <Button
                variant={isActive(pathname, item.href) ? "filled" : "subtle"}
                size="sm"
                radius="md"
                tt="none"
              >
                {item.label}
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
              {label}
            </Button>
          ))}
        </Group>

        <Group gap="sm">
          <Anchor component="a" href="/catalog" size="sm" c="dimmed">
            View catalog
          </Anchor>
          <form action={logout}>
            <Button type="submit" variant="default" size="sm" radius="md" tt="none">
              Sign out
            </Button>
          </form>
        </Group>
      </Group>
    </Paper>
  );
}

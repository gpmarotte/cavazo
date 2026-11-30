import Link from "next/link";
import { Button, Text } from "@mantine/core";

import { getSession } from "@/lib/auth";

/**
 * Session-aware Admin navigation item. Only administrators see this link.
 * Must be rendered inside a `<Suspense>` boundary.
 */
interface AdminNavLinkProps {
  mobile?: boolean;
}

export async function AdminNavLink({ mobile = false }: AdminNavLinkProps) {
  const session = await getSession();

  if (session?.role !== "ADMIN") {
    return null;
  }

  if (mobile) {
    return (
      <Button
        component="a"
        href="/admin"
        variant="subtle"
        radius="md"
        fullWidth
        justify="flex-start"
      >
        Admin
      </Button>
    );
  }

  return (
    <Link href="/admin" style={{ textDecoration: "none" }}>
      <Text component="span" size="sm" fw={500} c="dimmed">
        Admin
      </Text>
    </Link>
  );
}

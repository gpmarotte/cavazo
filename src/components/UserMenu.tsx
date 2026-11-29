import { Button, Group, Text } from "@mantine/core";

import { logout } from "@/lib/actions";
import { getSession } from "@/lib/auth";

/**
 * Session-aware header menu. Reads the signed session cookie (no database
 * lookup) and shows a sign-in button or the signed-in user with a sign-out
 * action. Must be rendered inside a `<Suspense>` boundary.
 */
export async function UserMenu() {
  const session = await getSession();

  if (!session?.userId) {
    return (
      <Button component="a" href="/login" variant="default" radius="md">
        Sign in
      </Button>
    );
  }

  return (
    <Group gap="sm">
      <Text size="sm" c="dimmed">
        {session.name ?? session.email}
      </Text>
      {session.role === "ADMIN" ? (
        <Button component="a" href="/admin" variant="light" size="sm" radius="md">
          Admin
        </Button>
      ) : null}
      <form action={logout}>
        <Button type="submit" variant="subtle" size="sm" radius="md">
          Sign out
        </Button>
      </form>
    </Group>
  );
}

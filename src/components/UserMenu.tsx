import { Button, Group, Text } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { logout } from "@/lib/actions";
import { getSession } from "@/lib/auth";

import classes from "./SiteHeader.module.css";

/**
 * Session-aware header menu. Reads the signed session cookie (no database
 * lookup) and shows a sign-in button or the signed-in user with a sign-out
 * action. Desktop only — on phones the same actions live in the nav drawer
 * (see `MobileAccountSection`). Must be rendered inside a `<Suspense>` boundary.
 */
export async function UserMenu() {
  const session = await getSession();
  const locale = await getLocale();
  const t = await getTranslations("Header");

  if (!session?.userId) {
    return (
      <Group gap="xs">
        <Button
          component="a"
          href={`/${locale}/signup`}
          variant="subtle"
          radius="md"
          visibleFrom="sm"
        >
          {t("signUp")}
        </Button>
        <Button component="a" href={`/${locale}/login`} variant="default" radius="md">
          {t("signIn")}
        </Button>
      </Group>
    );
  }

  return (
    <Group gap="sm">
      <Text size="sm" className={classes.navLink} visibleFrom="sm">
        {session.name ?? session.email}
      </Text>
      <form action={logout}>
        <Button type="submit" variant="subtle" size="sm" radius="md">
          {t("signOut")}
        </Button>
      </form>
    </Group>
  );
}

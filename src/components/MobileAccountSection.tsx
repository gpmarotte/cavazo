import { Button, Stack, Text } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { logout } from "@/lib/actions";
import { getSession } from "@/lib/auth";

import classes from "./SiteHeader.module.css";

/**
 * Account actions for the mobile drawer, replacing the header `UserMenu` on
 * phones: signed-out visitors get sign in / sign up, signed-in users see their
 * name and a sign-out action. Must be rendered inside a `<Suspense>` boundary.
 */
export async function MobileAccountSection() {
  const session = await getSession();
  const locale = await getLocale();
  const t = await getTranslations("Header");

  if (!session?.userId) {
    return (
      <Stack gap="xs">
        <Button
          component="a"
          href={`/${locale}/login`}
          variant="default"
          radius="md"
          fullWidth
          justify="flex-start"
        >
          {t("signIn")}
        </Button>
        <Button
          component="a"
          href={`/${locale}/signup`}
          variant="subtle"
          radius="md"
          fullWidth
          justify="flex-start"
        >
          {t("signUp")}
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={600} truncate className={classes.drawerLabel}>
        {session.name ?? session.email}
      </Text>
      <form action={logout}>
        <Button
          type="submit"
          variant="default"
          radius="md"
          fullWidth
          justify="flex-start"
        >
          {t("signOut")}
        </Button>
      </form>
    </Stack>
  );
}

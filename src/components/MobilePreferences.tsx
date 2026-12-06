import { Divider, Group, Stack, Text } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "./LanguageSwitcher";
import classes from "./SiteHeader.module.css";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Language and theme controls shared by the mobile nav drawers (storefront and
 * admin). Renders its own leading divider so callers can drop it straight into
 * the drawer stack.
 */
export async function MobilePreferences() {
  const t = await getTranslations("Header");

  return (
    <>
      <Divider my="xs" />
      <Stack gap="xs">
        <Text size="xs" className={classes.drawerLabel} fw={600}>
          {t("language")}
        </Text>
        <LanguageSwitcher />
      </Stack>
      <Group justify="space-between" mt="xs">
        <Text size="sm">{t("theme")}</Text>
        <ThemeToggle />
      </Group>
    </>
  );
}

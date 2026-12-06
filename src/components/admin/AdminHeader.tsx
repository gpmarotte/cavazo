import { Suspense } from "react";
import {
  Box,
  Button,
  Container,
  Group,
  Image,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { IconBottle, IconExternalLink } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { MobileAccountSection } from "@/components/MobileAccountSection";
import { MobileNav } from "@/components/MobileNav";
import { MobilePreferences } from "@/components/MobilePreferences";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import { Link } from "@/i18n/navigation";
import { getBrandName, getStoreSettings } from "@/lib/store";

import { AdminNav } from "./AdminNav";
import classes from "./AdminHeader.module.css";

/**
 * Back-office header. Mirrors the storefront chrome: brand on the left, then
 * either the inline controls (language, theme, account, way back to the shop)
 * from `sm` up, or a hamburger that opens the same items plus the section nav
 * in a drawer. The desktop section nav still lives below it in `AdminNav`.
 */
export async function AdminHeader() {
  const locale = await getLocale();
  const t = await getTranslations("AdminChrome");
  const brandName = await getBrandName();
  const settings = await getStoreSettings();

  return (
    <header className={classes.root}>
      <Container size="lg">
        <div className={classes.inner}>
          <Group gap="sm" wrap="nowrap">
            <Link href="/admin" aria-label={t("homeLabel")} className={classes.brand}>
              {settings?.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  alt={brandName}
                  h={32}
                  w="auto"
                  fit="contain"
                />
              ) : (
                <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
                  <IconBottle size={18} />
                </ThemeIcon>
              )}
              <Text component="span" fw={700} fz={22}>
                {brandName}
              </Text>
            </Link>
            <Text component="span" size="xs" fw={600} className={classes.role}>
              {t("role")}
            </Text>
          </Group>

          <Group gap="xs" justify="flex-end" wrap="nowrap">
            <Box visibleFrom="sm">
              <Group gap="xs" justify="flex-end" wrap="nowrap">
                <Button
                  component="a"
                  href={`/${locale}`}
                  variant="subtle"
                  size="sm"
                  radius="md"
                  leftSection={<IconExternalLink size={16} />}
                  aria-label={t("viewStorefront")}
                >
                  {t("viewStorefront")}
                </Button>
                <Box className={classes.language}>
                  <LanguageSwitcher />
                </Box>
                <ThemeToggle />
                <Suspense fallback={null}>
                  <UserMenu />
                </Suspense>
              </Group>
            </Box>
            <MobileNav>
              <AdminNav variant="drawer" />
              <Suspense fallback={null}>
                <MobileAccountSection />
              </Suspense>
              <MobilePreferences />
            </MobileNav>
          </Group>
        </div>
      </Container>
    </header>
  );
}

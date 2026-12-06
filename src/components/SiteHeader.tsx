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
import { IconBottle } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getBrandName, getStoreSettings, isDefaultStore } from "@/lib/store";

import { AdminNavLink } from "./AdminNavLink";
import { HeaderNavLink } from "./HeaderNavLink";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileAccountSection } from "./MobileAccountSection";
import { MobileNav } from "./MobileNav";
import { MobilePreferences } from "./MobilePreferences";
import { PlatformNavLink } from "./PlatformNavLink";
import classes from "./SiteHeader.module.css";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import { CartButton } from "./cart/CartButton";

/**
 * Shared site header: logo, primary nav, language and theme toggles, and the
 * session-aware user menu. Rendered on every page by the locale layout.
 */
export async function SiteHeader() {
  const locale = await getLocale();
  const t = await getTranslations("Header");
  const brandName = await getBrandName();
  const settings = await getStoreSettings();
  const showForShops = await isDefaultStore();

  const navFallback = (
    <>
      <Link href="/" style={{ textDecoration: "none" }}>
        <Text component="span" size="sm" className={classes.navLink}>
          {t("home")}
        </Text>
      </Link>
      <Link href="/catalog" style={{ textDecoration: "none" }}>
        <Text component="span" size="sm" className={classes.navLink}>
          {t("catalog")}
        </Text>
      </Link>
    </>
  );

  return (
    <header>
      <Container size="lg">
        <div className={classes.header}>
          <Link
            href="/"
            aria-label={brandName}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <Group gap="sm" wrap="nowrap">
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
            </Group>
          </Link>

          <Group gap="md" justify="center" visibleFrom="sm">
            <Suspense fallback={navFallback}>
              <HeaderNavLink href="/" label={t("home")} />
              <HeaderNavLink href="/catalog" label={t("catalog")} />
            </Suspense>
            {showForShops ? (
              <a href={`/${locale}#for-shops`} style={{ textDecoration: "none" }}>
                <Text component="span" size="sm" className={classes.navLink}>
                  {t("forShops")}
                </Text>
              </a>
            ) : null}
            <Suspense fallback={null}>
              <AdminNavLink />
            </Suspense>
            <Suspense fallback={null}>
              <PlatformNavLink />
            </Suspense>
          </Group>

          <Group gap="sm" justify="flex-end" wrap="nowrap">
            <Box visibleFrom="sm">
              <Suspense fallback={null}>
                <LanguageSwitcher />
              </Suspense>
            </Box>
            <Box visibleFrom="sm">
              <ThemeToggle />
            </Box>
            <CartButton />
            <Box visibleFrom="sm">
              <Suspense
                fallback={
                  <Button variant="default" radius="md" disabled>
                    {t("signIn")}
                  </Button>
                }
              >
                <UserMenu />
              </Suspense>
            </Box>
            <MobileNav>
              <Button
                component="a"
                href={`/${locale}`}
                variant="subtle"
                radius="md"
                fullWidth
                justify="flex-start"
              >
                {t("home")}
              </Button>
              <Button
                component="a"
                href={`/${locale}/catalog`}
                variant="subtle"
                radius="md"
                fullWidth
                justify="flex-start"
              >
                {t("catalog")}
              </Button>
              {showForShops ? (
                <Button
                  component="a"
                  href={`/${locale}#for-shops`}
                  variant="subtle"
                  radius="md"
                  fullWidth
                  justify="flex-start"
                >
                  {t("forShops")}
                </Button>
              ) : null}
              <Suspense fallback={null}>
                <AdminNavLink mobile />
              </Suspense>
              <Suspense fallback={null}>
                <PlatformNavLink mobile />
              </Suspense>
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

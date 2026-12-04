import { Suspense } from "react";
import {
  Box,
  Button,
  Container,
  Group,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { IconBottle, IconExternalLink } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import { Link } from "@/i18n/navigation";

import classes from "./PlatformHeader.module.css";

/**
 * Platform console header. Shows the app identity (not a tenant's branding),
 * the operator role chip, and the session-aware account menu with sign-out.
 */
export async function PlatformHeader() {
  const locale = await getLocale();
  const t = await getTranslations("PlatformChrome");

  return (
    <header className={classes.root}>
      <Container size="lg">
        <div className={classes.inner}>
          <Group gap="sm" wrap="nowrap">
            <Link
              href="/platform"
              aria-label={t("homeLabel")}
              className={classes.brand}
            >
              <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
                <IconBottle size={18} />
              </ThemeIcon>
              <Text component="span" fw={700} fz={22} className={classes.brandText}>
                {t("appName")}
              </Text>
            </Link>
            <Text component="span" size="xs" fw={600} className={classes.role}>
              {t("role")}
            </Text>
          </Group>

          <Group gap="xs" justify="flex-end" wrap="nowrap">
            <Button
              component="a"
              href={`/${locale}`}
              variant="subtle"
              size="sm"
              radius="md"
              leftSection={<IconExternalLink size={16} />}
              aria-label={t("viewSite")}
              visibleFrom="sm"
            >
              <Text component="span" className={classes.viewSiteLabel}>
                {t("viewSite")}
              </Text>
            </Button>
            <Box visibleFrom="sm">
              <LanguageSwitcher />
            </Box>
            <Box visibleFrom="sm">
              <ThemeToggle />
            </Box>
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          </Group>
        </div>
      </Container>
    </header>
  );
}

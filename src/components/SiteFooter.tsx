import {
  Box,
  Container,
  Group,
  Image,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { IconBottle } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getBrandName, getStoreSettings, isDefaultStore } from "@/lib/store";

import classes from "./SiteFooter.module.css";

/** Shared closing footer for the public storefront. */
export async function SiteFooter() {
  const locale = await getLocale();
  const t = await getTranslations("Home");
  const brandName = await getBrandName();
  const settings = await getStoreSettings();
  const showForShops = await isDefaultStore();
  const year = new Date().getFullYear();

  return (
    <Box component="footer" className={classes.footer} py="xl">
      <Container size="lg">
        <Group justify="space-between" align="flex-start" gap="lg">
          <Stack gap={4} maw={460}>
            <Group gap="sm">
              {settings?.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  alt={brandName}
                  h={24}
                  w="auto"
                  fit="contain"
                />
              ) : (
                <ThemeIcon variant="filled" color="wine" size="sm" radius="md">
                  <IconBottle size={14} stroke={1.5} />
                </ThemeIcon>
              )}
              <Text fw={600}>{brandName}</Text>
            </Group>
            <Text size="sm" className={classes.muted}>
              {t("footer.copyright", { year, brand: brandName })}
            </Text>
          </Stack>

          <Group gap="lg" align="center">
            <Link href="/" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" className={classes.footerLink}>
                {t("footer.home")}
              </Text>
            </Link>
            <Link href="/catalog" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" className={classes.footerLink}>
                {t("footer.catalog")}
              </Text>
            </Link>
            {showForShops ? (
              <a
                href={`/${locale}#for-shops`}
                style={{ textDecoration: "none" }}
              >
                <Text component="span" size="sm" className={classes.footerLink}>
                  {t("footer.forShops")}
                </Text>
              </a>
            ) : null}
            <Link href="/login" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" className={classes.footerLink}>
                {t("footer.signIn")}
              </Text>
            </Link>
          </Group>
        </Group>
      </Container>
    </Box>
  );
}

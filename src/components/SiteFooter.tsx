import {
  ActionIcon,
  Box,
  Container,
  Group,
  Image,
  Stack,
  Text,
} from "@mantine/core";
import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconMail,
} from "@tabler/icons-react";
import { Anta } from "next/font/google";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getBrandName, getStoreSettings, isDefaultStore } from "@/lib/store";

import classes from "./SiteFooter.module.css";

const anta = Anta({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

/** Shared closing footer for the public storefront. */
export async function SiteFooter() {
  const locale = await getLocale();
  const t = await getTranslations("Home");
  const brandName = await getBrandName();
  const settings = await getStoreSettings();
  const showForShops = await isDefaultStore();
  const year = new Date().getFullYear();
  const contactEmail = settings?.contactEmail?.trim();

  const socialLinks: {
    href: string;
    label: string;
    Icon: typeof IconBrandWhatsapp;
  }[] = [];
  if (settings?.whatsappUrl) {
    socialLinks.push({
      href: settings.whatsappUrl,
      label: t("footer.whatsapp"),
      Icon: IconBrandWhatsapp,
    });
  }
  if (settings?.instagramUrl) {
    socialLinks.push({
      href: settings.instagramUrl,
      label: t("footer.instagram"),
      Icon: IconBrandInstagram,
    });
  }
  if (settings?.facebookUrl) {
    socialLinks.push({
      href: settings.facebookUrl,
      label: t("footer.facebook"),
      Icon: IconBrandFacebook,
    });
  }

  return (
    <Box component="footer" className={classes.footer} py="xl">
      <Container size="lg">
        <Group justify="space-between" align="flex-start" gap="lg">
          <Stack gap={4} maw={460}>
            <Group gap="sm">
              <Image
                src={settings?.logoUrl || "/Cavazo.svg"}
                alt={brandName}
                h={24}
                w="auto"
                fit="contain"
              />
              <Text fw={600}>{brandName}</Text>
            </Group>
            {contactEmail || socialLinks.length > 0 ? (
              <Group gap="md" mt={4} align="center" wrap="wrap">
                {contactEmail ? (
                  <Text
                    component="a"
                    href={`mailto:${contactEmail}`}
                    size="sm"
                    className={classes.footerLink}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <IconMail size={16} stroke={1.5} aria-hidden />
                    {contactEmail}
                  </Text>
                ) : null}
                {socialLinks.length > 0 ? (
                  <Group gap={2}>
                    {socialLinks.map(({ href, label, Icon }) => (
                      <ActionIcon
                        key={label}
                        component="a"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        variant="subtle"
                        color="gray"
                        size="lg"
                      >
                        <Icon size={22} stroke={1.5} />
                      </ActionIcon>
                    ))}
                  </Group>
                ) : null}
              </Group>
            ) : null}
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

        <Text size="sm" className={classes.muted} mt="lg">
          {t("footer.copyright", { year, brand: brandName })}
        </Text>

        <Group gap={6} align="center" mt={6} wrap="wrap">
          <Image
            src="/images/landing/GaloLabsColor.svg"
            alt=""
            aria-hidden
            h={16}
            w={16}
            fit="contain"
          />
          <Text size="sm" className={classes.muted}>
            {t.rich("footer.galoLabsCopyright", {
              year,
              brand: (chunks) => (
                <span className={anta.className}>{chunks}</span>
              ),
            })}
          </Text>
          <Text
            component="a"
            href="mailto:gpmarotte@yahoo.com"
            size="sm"
            className={classes.footerLink}
          >
            gpmarotte@yahoo.com
          </Text>
        </Group>
      </Container>
    </Box>
  );
}

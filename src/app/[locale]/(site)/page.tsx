import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  IconArrowDown,
  IconArrowRight,
  IconArrowUpRight,
  IconBook,
  IconMail,
  IconPackage,
  IconReceipt,
} from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { SiteFooter } from "@/components/SiteFooter";
import { ProductThumb } from "@/components/catalog/ProductThumb";
import { Link } from "@/i18n/navigation";
import { getTextOverride } from "@/i18n/merge-messages";
import { getFeaturedProducts, type CatalogProduct } from "@/lib/catalog";
import {
  DEFAULT_CURRENCY,
  formatAttributeValue,
  formatPrice,
} from "@/lib/format";
import { getBrandName, getStoreSettings, isDefaultStore } from "@/lib/store";
import { getStoreHeadline } from "@/lib/store-title";

import classes from "./page.module.css";

// Branding and settings are request-scoped, so the page cannot be prerendered.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const brandName = await getBrandName();
  const title = `${brandName} — ${await getStoreHeadline(locale)}`;

  return {
    title: { absolute: title },
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        es: "/es",
      },
    },
    openGraph: {
      type: "website",
      siteName: brandName,
      title,
      description: t("siteDescription"),
      url: `/${locale}`,
      locale: locale === "es" ? "es_ES" : "en_US",
    },
  };
}

export default async function Home() {
  const locale = await getLocale();
  const t = await getTranslations("Home");
  const settings = await getStoreSettings();
  const currency = settings?.currency ?? DEFAULT_CURRENCY;
  const showForShops = await isDefaultStore();
  const contactEmail = process.env.CONTACT_EMAIL?.trim() || "hello@cavazo.app";

  const titleStart =
    getTextOverride(settings?.textOverrides, locale, "Home", "titleStart") ??
    t("titleStart");
  const titleHighlight =
    getTextOverride(
      settings?.textOverrides,
      locale,
      "Home",
      "titleHighlight"
    ) ?? t("titleHighlight");
  const subtitle =
    getTextOverride(settings?.textOverrides, locale, "Home", "subtitle") ??
    t("subtitle");
  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    t("shop.mailSubject")
  )}&body=${encodeURIComponent(t("shop.mailBody"))}`;

  return (
    <Box>
      <Box
        className={classes.hero}
        style={
          settings?.heroImageUrl
            ? ({
                "--hero-image": `url("${settings.heroImageUrl}")`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <Container size="lg" pt={{ base: 48, sm: 80 }} pb={{ base: 40, sm: 56 }}>
          <Stack gap={0} maw={920} className={classes.heroContent}>
            <Box w={48} h={2} bg="wine.3" mb="lg" aria-hidden />
            <Title
              order={1}
              c="white"
              fz={{ base: 38, sm: 48 }}
              lh={1.1}
              style={{ textWrap: "balance" }}
            >
              {titleStart}{" "}
              <Text
                component="span"
                inherit
                className={classes.heroHighlight}
              >
                {titleHighlight}
              </Text>
            </Title>
            <Text size="lg" mt="lg" maw={640} className={classes.secondary}>
              {subtitle}
            </Text>
            <Group mt="xl" gap="md">
              <Button
                component="a"
                href={`/${locale}/catalog`}
                size="md"
                radius="md"
                rightSection={<IconArrowRight size={16} />}
              >
                {t("browse")}
              </Button>
              {showForShops ? (
                <Button
                  component="a"
                  href="#for-shops"
                  size="md"
                  radius="md"
                  variant="white"
                  rightSection={<IconArrowDown size={16} />}
                >
                  {t("forShops")}
                </Button>
              ) : null}
            </Group>
            {showForShops ? (
              <Text size="sm" mt="md" className={classes.muted}>
                {t("browseNoAccount")}
              </Text>
            ) : null}
          </Stack>
        </Container>
      </Box>

      <Container size="lg" pb={{ base: 48, sm: 72 }}>
        <Suspense fallback={<CellarFallback />}>
          <Cellar locale={locale} currency={currency} />
        </Suspense>
      </Container>

      {showForShops ? (
        <ShopBand
          locale={locale}
          currency={currency}
          mailtoHref={mailtoHref}
        />
      ) : null}
      <SiteFooter />
    </Box>
  );
}

async function Cellar({
  locale,
  currency,
}: {
  locale: string;
  currency: string;
}) {
  const t = await getTranslations("Home");
  const products = await getFeaturedProducts(3);

  if (products.length === 0) {
    return (
      <Stack gap="sm" py="xl">
        <Title order={2} fz={{ base: 26, sm: 34 }}>
          {t("cellar.emptyTitle")}
        </Title>
        <Text className={classes.muted}>{t("cellar.emptyText")}</Text>
        <Button
          component="a"
          href={`/${locale}/catalog`}
          variant="light"
          color="wine"
          radius="md"
          w="fit-content"
          mt="sm"
          rightSection={<IconArrowRight size={16} />}
        >
          {t("browse")}
        </Button>
      </Stack>
    );
  }

  return (
    <Box component="section" id="cellar" aria-labelledby="cellar-title">
      <Group justify="space-between" align="flex-end" gap="md" mb="lg">
        <Title order={2} id="cellar-title" fz={{ base: 26, sm: 34 }}>
          {t("cellar.title")}
        </Title>
        <Text size="sm" className={classes.muted}>
          {t("cellar.demo")}
        </Text>
      </Group>

      <Box className={classes.ledger}>
        {products.map((product) => (
          <CellarRow
            key={product.id}
            product={product}
            locale={locale}
            currency={currency}
          />
        ))}
      </Box>

      <Button
        component="a"
        href={`/${locale}/catalog`}
        variant="subtle"
        color="wine"
        radius="md"
        mt="lg"
        rightSection={<IconArrowRight size={16} />}
      >
        {t("cellar.viewAll")}
      </Button>
    </Box>
  );
}

function CellarRow({
  product,
  locale,
  currency,
}: {
  product: CatalogProduct;
  locale: string;
  currency: string;
}) {
  const vintage =
    product.attributes?.vintage != null
      ? formatAttributeValue(product.attributes.vintage)
      : null;
  const note = product.tastingNotes ?? product.description;
  const meta = [product.producer, product.region].filter(Boolean).join(" · ");

  return (
    <Link href={`/catalog/${product.id}`} className={classes.ledgerRow}>
      <Text className={classes.vintage} c="wine" fw={700}>
        {vintage ?? "—"}
      </Text>
      <Group
        gap="md"
        wrap="nowrap"
        align="flex-start"
        className={classes.ledgerBody}
      >
        <ProductThumb imageUrl={product.imageUrl} />
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          <Group gap="sm" wrap="wrap">
            <Text fw={600} size="lg">
              {product.name}
            </Text>
            <Text size="xs" className={classes.muted}>
              {product.category.name}
            </Text>
          </Group>
          {meta ? (
            <Text size="sm" className={classes.muted}>
              {meta}
            </Text>
          ) : null}
          {note ? (
            <Text size="sm" className={classes.muted} lineClamp={2}>
              {note}
            </Text>
          ) : null}
        </Stack>
      </Group>
      <Group gap="sm" wrap="nowrap" className={classes.ledgerAside}>
        <Text fw={700}>{formatPrice(product.price, locale, currency)}</Text>
        <IconArrowUpRight size={18} stroke={1.5} />
      </Group>
    </Link>
  );
}

function CellarFallback() {
  return (
    <Stack gap="md" py="xl">
      <Skeleton height={30} width={240} />
      <Skeleton height={96} />
      <Skeleton height={96} />
      <Skeleton height={96} />
    </Stack>
  );
}

async function ShopBand({
  locale,
  currency,
  mailtoHref,
}: {
  locale: string;
  currency: string;
  mailtoHref: string;
}) {
  const t = await getTranslations("Home");

  return (
    <Box
      component="section"
      id="for-shops"
      aria-labelledby="for-shops-title"
      className={classes.shopBand}
      py={{ base: 48, sm: 72 }}
    >
      <Container size="lg">
        <SimpleGrid
          cols={{ base: 1, md: 2 }}
          spacing={{ base: 40, md: 64 }}
          verticalSpacing="xl"
        >
          <Stack gap="lg" maw={560}>
            <Title
              order={2}
              id="for-shops-title"
              fz={{ base: 28, sm: 34 }}
              lh={1.2}
              style={{ textWrap: "balance" }}
            >
              {t("shop.title")}
            </Title>
            <Text size="lg" className={classes.bandText}>
              {t("shop.text")}
            </Text>

            <Stack gap="sm">
              <ShopPoint icon={<IconBook size={14} stroke={1.5} />}>
                {t("shop.catalog")}
              </ShopPoint>
              <ShopPoint icon={<IconPackage size={14} stroke={1.5} />}>
                {t("shop.stock")}
              </ShopPoint>
              <ShopPoint icon={<IconReceipt size={14} stroke={1.5} />}>
                {t("shop.orders")}
              </ShopPoint>
            </Stack>

            <Button
              component="a"
              href={mailtoHref}
              size="md"
              radius="md"
              w="fit-content"
              rightSection={<IconMail size={16} />}
            >
              {t("shop.cta")}
            </Button>
          </Stack>

          <Paper shadow="sm" p="xl" radius="md" className={classes.sampleSlip}>
            <Group justify="space-between" align="center">
              <div>
                <Text size="xs" className={classes.muted}>
                  {t("shop.sampleOrder")}
                </Text>
                <Text fw={600}>{t("shop.sampleOrderNumber")}</Text>
              </div>
              <Group gap={6} wrap="nowrap">
                <Box
                  w={6}
                  h={6}
                  bg="green"
                  style={{ borderRadius: "50%" }}
                  aria-hidden
                />
                <Text size="xs" fw={600}>
                  {t("shop.sampleStatus")}
                </Text>
              </Group>
            </Group>

            <Divider my="md" />

            <Stack gap="xs">
              <Text size="sm">{t("shop.sampleItemOne")}</Text>
              <Text size="sm">{t("shop.sampleItemTwo")}</Text>
            </Stack>

            <Divider my="md" />

            <Group justify="space-between" align="center">
              <Text size="sm" className={classes.muted}>
                {t("shop.sampleTotal")}
              </Text>
              <Text fw={700}>{formatPrice("59", locale, currency)}</Text>
            </Group>

            <Text size="xs" mt="md" className={classes.muted}>
              {t("shop.sampleNote")}
            </Text>
          </Paper>
        </SimpleGrid>
      </Container>
    </Box>
  );
}

function ShopPoint({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Group gap="sm" wrap="nowrap">
      <ThemeIcon variant="light" color="wine" size="sm" radius="sm">
        {icon}
      </ThemeIcon>
      <Text size="sm" fw={500}>
        {children}
      </Text>
    </Group>
  );
}

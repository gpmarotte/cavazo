import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  Badge,
  Container,
  Divider,
  Group,
  Image,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { AddToCartControl } from "@/components/cart/AddToCartControl";
import { Link } from "@/i18n/navigation";
import { humanizeAttributeName } from "@/lib/attributes";
import { getPublishedProduct } from "@/lib/catalog";
import { formatAttributeValue, formatPrice } from "@/lib/format";
import { getStoreCurrency, isDefaultStore } from "@/lib/store";

const secondaryText = {
  color: "var(--mantine-color-text)",
  opacity: 0.7,
  textWrap: "pretty" as const,
};

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/catalog/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("product") };
}

export default async function ProductPage(props: PageProps<"/[locale]/catalog/[id]">) {
  const t = await getTranslations("Product");

  return (
    <div>
      <Container size="lg" py={40}>
        <Suspense fallback={<Text style={secondaryText}>{t("loading")}</Text>}>
          <ProductDetail params={props.params} />
        </Suspense>
      </Container>
    </div>
  );
}

async function ProductDetail({
  params,
}: Pick<PageProps<"/[locale]/catalog/[id]">, "params">) {
  const { id } = await params;
  const product = await getPublishedProduct(id);
  const locale = await getLocale();
  const currency = await getStoreCurrency();
  const showDemoNotice = await isDefaultStore();
  const t = await getTranslations("Product");

  if (!product) {
    notFound();
  }

  return (
    <Stack gap="lg">
      <div>
        <Link href="/catalog" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" style={secondaryText}>
            {t("backToCatalog")}
          </Text>
        </Link>

        <Group gap="xs" mt={12}>
          <Badge variant="light" color="wine" tt="none">
            {product.category.name}
          </Badge>
        </Group>

        <Title order={1} mt={8}>
          {product.name}
        </Title>

        {product.producer ? (
          <Text mt={4} style={secondaryText}>
            {product.producer}
          </Text>
        ) : null}
        {showDemoNotice ? (
          <Text size="sm" mt={8} style={secondaryText}>
            {t("demoNotice")}
          </Text>
        ) : null}
      </div>

      {product.imageUrl ? (
        <Image
          src={product.imageUrl}
          alt={product.name}
          radius="md"
          fit="cover"
          height={320}
          maw={480}
        />
      ) : null}

      <Text fw={700} size="xl" c="wine">
        {formatPrice(product.price, locale, currency)}
      </Text>

      <AddToCartControl
        productId={product.id}
        name={product.name}
        unitPrice={product.price}
        stock={product.stock}
      />

      {product.description ? (
        <Text style={{ textWrap: "pretty" }}>{product.description}</Text>
      ) : null}

      {product.tastingNotes ? (
        <div>
          <Text fw={600}>{t("tastingNotes")}</Text>
          <Text style={secondaryText}>{product.tastingNotes}</Text>
        </div>
      ) : null}

      <Paper withBorder p="md" radius="md">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Field label={t("producer")} value={product.producer} />
          <Field label={t("region")} value={product.region} />
          <Field
            label={t("alcohol")}
            value={product.alcohol ? `${product.alcohol}%` : null}
          />
          <Field label={t("bottleSize")} value={product.bottleSize} />
        </SimpleGrid>

        <AttributeList attributes={product.attributes} />
      </Paper>
    </Stack>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) {
    return null;
  }
  return (
    <div>
      <Text size="xs" style={secondaryText} tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text>{value}</Text>
    </div>
  );
}

async function AttributeList({
  attributes,
}: {
  attributes: Record<string, unknown> | null;
}) {
  if (!attributes) {
    return null;
  }

  const entries = Object.entries(attributes).filter(([, value]) => value != null);
  if (entries.length === 0) {
    return null;
  }

  const t = await getTranslations("Attributes");

  return (
    <>
      <Divider my="md" />
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        {entries.map(([key, value]) => (
          <Field
            key={key}
            label={t.has(key) ? t(key) : humanizeAttributeName(key)}
            value={formatAttributeValue(value)}
          />
        ))}
      </SimpleGrid>
    </>
  );
}

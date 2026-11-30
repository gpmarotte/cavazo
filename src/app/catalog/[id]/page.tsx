import Link from "next/link";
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

import { SiteHeader } from "@/components/SiteHeader";
import { AddToCartControl } from "@/components/cart/AddToCartControl";
import { getPublishedProduct } from "@/lib/catalog";
import { formatAttributeValue, formatPrice } from "@/lib/format";

export const metadata = {
  title: "Product — Cavazo",
};

export default function ProductPage(props: PageProps<"/catalog/[id]">) {
  return (
    <div>
      <SiteHeader />
      <Container size="lg" py={40}>
        <Suspense fallback={<Text c="dimmed">Loading…</Text>}>
          <ProductDetail params={props.params} />
        </Suspense>
      </Container>
    </div>
  );
}

async function ProductDetail({
  params,
}: Pick<PageProps<"/catalog/[id]">, "params">) {
  const { id } = await params;
  const product = await getPublishedProduct(id);

  if (!product) {
    notFound();
  }

  return (
    <Stack gap="lg">
      <div>
        <Link href="/catalog" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" c="dimmed">
            ← Back to catalog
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
          <Text c="dimmed" mt={4}>
            {product.producer}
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
        {formatPrice(product.price)}
      </Text>

      <AddToCartControl
        productId={product.id}
        name={product.name}
        unitPrice={product.price}
        stock={product.stock}
      />

      {product.description ? <Text>{product.description}</Text> : null}

      {product.tastingNotes ? (
        <div>
          <Text fw={600}>Tasting notes</Text>
          <Text c="dimmed">{product.tastingNotes}</Text>
        </div>
      ) : null}

      <Paper withBorder p="md" radius="md">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Field label="Producer" value={product.producer} />
          <Field label="Region" value={product.region} />
          <Field
            label="Alcohol"
            value={product.alcohol ? `${product.alcohol}%` : null}
          />
          <Field label="Bottle size" value={product.bottleSize} />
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
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text>{value}</Text>
    </div>
  );
}

function AttributeList({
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

  return (
    <>
      <Divider my="md" />
      <Stack gap="xs">
        {entries.map(([key, value]) => (
          <Group key={key} justify="space-between" gap="md">
            <Text size="sm" c="dimmed" tt="capitalize">
              {key}
            </Text>
            <Text size="sm" fw={500} style={{ flex: 1 }} ta="right">
              {formatAttributeValue(value)}
            </Text>
          </Group>
        ))}
      </Stack>
    </>
  );
}

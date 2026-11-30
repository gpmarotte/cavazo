import Link from "next/link";
import { Badge, Card, Group, Image, Stack, Text } from "@mantine/core";

import type { CatalogProduct } from "@/lib/catalog";
import { attributesSummary, formatPrice } from "@/lib/format";

export function ProductCard({ product }: { product: CatalogProduct }) {
  const summary = attributesSummary(product.attributes);

  return (
    <Link
      href={`/catalog/${product.id}`}
      style={{ textDecoration: "none", color: "inherit", display: "block", height: "100%" }}
    >
      <Card withBorder radius="md" padding="lg" h="100%">
        <Stack gap="xs">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              height={160}
              fit="cover"
              radius="md"
              loading="lazy"
            />
          ) : null}

          <Group justify="space-between" align="flex-start" gap="xs" wrap="nowrap">
            <Text fw={600} size="lg" style={{ flex: 1 }}>
              {product.name}
            </Text>
            <Badge variant="light" color="wine" tt="none">
              {product.category.name}
            </Badge>
          </Group>

          {summary ? (
            <Text size="sm" c="dimmed">
              {summary}
            </Text>
          ) : null}

          {product.producer ? (
            <Text size="sm" c="dimmed">
              {product.producer}
            </Text>
          ) : null}

          <Text fw={700}>{formatPrice(product.price)}</Text>
        </Stack>
      </Card>
    </Link>
  );
}

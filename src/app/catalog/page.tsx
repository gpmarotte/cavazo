import { Suspense } from "react";
import { Container, SimpleGrid, Stack, Text, Title } from "@mantine/core";

import { CategoryNav } from "@/components/CategoryNav";
import { ProductCard } from "@/components/ProductCard";
import { SiteHeader } from "@/components/SiteHeader";
import { getCategoryTree, getPublishedProducts } from "@/lib/catalog";

export const metadata = {
  title: "Catalog — Cavazo",
};

export default function CatalogPage(props: PageProps<"/catalog">) {
  return (
    <div>
      <SiteHeader />
      <Container size="lg" py={40}>
        <Title order={1}>Catalog</Title>
        <Text c="dimmed" mt={4}>
          Browse our full selection.
        </Text>

        <Suspense fallback={<CatalogFallback />}>
          <CatalogContent searchParams={props.searchParams} />
        </Suspense>
      </Container>
    </div>
  );
}

async function CatalogContent({
  searchParams,
}: Pick<PageProps<"/catalog">, "searchParams">) {
  const { category } = await searchParams;
  const slug =
    typeof category === "string" && category.length > 0 ? category : undefined;

  const [categories, products] = await Promise.all([
    getCategoryTree(),
    getPublishedProducts(slug),
  ]);

  return (
    <Stack gap="lg" mt={24}>
      <CategoryNav categories={categories} activeSlug={slug} />

      {products.length === 0 ? (
        <Text c="dimmed">
          No products found{slug ? " in this category" : ""}.
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function CatalogFallback() {
  return (
    <Text c="dimmed" mt={24}>
      Loading catalog…
    </Text>
  );
}

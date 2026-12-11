import { Suspense } from "react";
import {
  Box,
  Button,
  Container,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { CatalogRow } from "@/components/catalog/CatalogRow";
import { CatalogToolbar } from "@/components/catalog/CatalogToolbar";
import { CategoryNav } from "@/components/CategoryNav";
import { SiteFooter } from "@/components/SiteFooter";
import { redirect } from "@/i18n/navigation";
import {
  getCatalogFacets,
  getCategoryTree,
  getPublishedProducts,
  type CategoryNode,
} from "@/lib/catalog";
import {
  buildCatalogHref,
  hasActiveFilters,
  isCatalogSort,
  isPriceBandKey,
  type CatalogQuery,
} from "@/lib/catalog-filters";
import { getStoreCurrency, isDefaultStore } from "@/lib/store";

import classes from "./page.module.css";

const secondaryText = {
  color: "var(--mantine-color-text)",
  opacity: 0.7,
  textWrap: "pretty" as const,
};

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/catalog">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("catalog"),
    alternates: {
      canonical: `/${locale}/catalog`,
      languages: {
        en: "/en/catalog",
        es: "/es/catalog",
      },
    },
  };
}

export default async function CatalogPage(
  props: PageProps<"/[locale]/catalog">
) {
  const t = await getTranslations("Catalog");

  return (
    <Box>
      <Container size="lg" py={40}>
        <Title order={1}>{t("title")}</Title>
        <Text mt={4} style={secondaryText}>
          {t("subtitle")}
        </Text>
        <Suspense fallback={null}>
          <DemoNotice />
        </Suspense>

        <Suspense fallback={<CatalogFallback />}>
          <CatalogContent searchParams={props.searchParams} />
        </Suspense>
      </Container>
      <Suspense fallback={null}>
        <SiteFooter />
      </Suspense>
    </Box>
  );
}

/**
 * The "demo catalog" line only makes sense on the default demo store; real
 * tenants get no such notice. Streamed behind `<Suspense>` because it reads
 * request-scoped store data.
 */
async function DemoNotice() {
  if (!(await isDefaultStore())) {
    return null;
  }
  const t = await getTranslations("Catalog");
  return (
    <Text size="sm" mt={8} style={secondaryText}>
      {t("demoNotice")}
    </Text>
  );
}

/**
 * Resolves the request's filters. Kept separate from the query logic below:
 * Cache Components treats an async component that awaits `searchParams` and
 * then performs uncached reads as a blocking read, even with the Suspense
 * boundary above, so the data access lives in `CatalogData`.
 */
async function CatalogContent({
  searchParams,
}: Pick<PageProps<"/[locale]/catalog">, "searchParams">) {
  const query = parseCatalogQuery(await searchParams);
  return <CatalogData query={query} />;
}

async function CatalogData({ query }: { query: CatalogQuery }) {
  const t = await getTranslations("Catalog");
  const locale = await getLocale();
  const [categories, facets, currency] = await Promise.all([
    getCategoryTree(),
    getCatalogFacets(),
    getStoreCurrency(),
  ]);
  const activeCategory = findActiveCategory(categories, query.category);
  const validProducer =
    query.producer && facets.producers.includes(query.producer)
      ? query.producer
      : undefined;
  const validRegion =
    query.region && facets.regions.includes(query.region)
      ? query.region
      : undefined;
  const validVarietal =
    query.varietal && facets.varietals.includes(query.varietal)
      ? query.varietal
      : undefined;

  if (
    (query.category && !activeCategory) ||
    (query.producer && !validProducer) ||
    (query.region && !validRegion) ||
    (query.varietal && !validVarietal)
  ) {
    redirect({
      href: buildCatalogHref({
        ...query,
        category: activeCategory ? query.category : undefined,
        producer: validProducer,
        region: validRegion,
        varietal: validVarietal,
      }),
      locale,
    });
  }

  const products = await getPublishedProducts(query);

  return (
    <Stack gap="lg" mt={24}>
      <CategoryNav
        categories={categories}
        activeSlug={query.category}
        query={query}
      />

      <CatalogToolbar
        query={query}
        producers={facets.producers}
        regions={facets.regions}
        varietals={facets.varietals}
        resultCount={products.length}
      />

      <Title order={2} className={classes.srOnly}>
        {t("listTitle")}
      </Title>

      {products.length === 0 ? (
        <EmptyState
          query={query}
          locale={locale}
          categoryName={activeCategory?.child?.name ?? activeCategory?.root.name}
        />
      ) : (
        <ul className={classes.list}>
          {products.map((product) => (
            <CatalogRow
              key={product.id}
              product={product}
              locale={locale}
              currency={currency}
            />
          ))}
        </ul>
      )}
    </Stack>
  );
}

function parseCatalogQuery(
  params: Record<string, string | string[] | undefined>
): CatalogQuery {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  const price = first(params.price);
  const sort = first(params.sort);

  return {
    ...(first(params.category)
      ? { category: first(params.category) }
      : {}),
    ...(first(params.producer) ? { producer: first(params.producer) } : {}),
    ...(first(params.region) ? { region: first(params.region) } : {}),
    ...(first(params.varietal)
      ? { varietal: first(params.varietal) }
      : {}),
    ...(isPriceBandKey(price) ? { price } : {}),
    ...(isCatalogSort(sort) ? { sort } : {}),
  };
}

function findActiveCategory(
  categories: CategoryNode[],
  slug?: string
): { root: CategoryNode; child?: CategoryNode } | null {
  if (!slug) return null;

  for (const root of categories) {
    if (root.slug === slug) {
      return { root };
    }
    const child = root.children.find((item) => item.slug === slug);
    if (child) {
      return { root, child };
    }
  }

  return null;
}

async function EmptyState({
  query,
  locale,
  categoryName,
}: {
  query: CatalogQuery;
  locale: string;
  categoryName?: string;
}) {
  const t = await getTranslations("Catalog");
  const filtered = hasActiveFilters(query);
  const onlyCategory =
    Boolean(query.category) &&
    !query.region &&
    !query.varietal &&
    !query.price;

  return (
    <Stack gap="sm" py="xl">
      <Title order={2} fz={26}>
        {t("emptyTitle")}
      </Title>
      <Text style={secondaryText}>
        {!filtered
          ? t("emptyText")
          : onlyCategory && categoryName
            ? t("emptyCategory", { category: categoryName })
            : t("emptyFiltered")}
      </Text>
      {filtered ? (
        <Button
          component="a"
          href={`/${locale}${buildCatalogHref(query, {
            category: undefined,
            producer: undefined,
            region: undefined,
            varietal: undefined,
            price: undefined,
          })}`}
          variant="light"
          color="wine"
          radius="md"
          w="fit-content"
        >
          {t("showAll")}
        </Button>
      ) : null}
    </Stack>
  );
}

function CatalogFallback() {
  return (
    <Stack gap="md" mt={24}>
      <Skeleton height={36} w="100%" maw={360} />
      <Skeleton height={42} w="100%" maw={640} />
      <Stack gap={0}>
        <Skeleton height={104} />
        <Skeleton height={104} />
        <Skeleton height={104} />
        <Skeleton height={104} />
      </Stack>
    </Stack>
  );
}

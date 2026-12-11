export const PRICE_BANDS = [
  { key: "under20", min: 0, max: 20 },
  { key: "from20to40", min: 20, max: 40 },
  { key: "from40to80", min: 40, max: 80 },
  { key: "over80", min: 80, max: null },
] as const;

export type PriceBandKey = (typeof PRICE_BANDS)[number]["key"];

export const CATALOG_SORTS = [
  "wine-first",
  "price-asc",
  "price-desc",
  "name-asc",
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

export type CatalogQuery = {
  category?: string;
  producer?: string;
  region?: string;
  varietal?: string;
  price?: PriceBandKey;
  sort?: CatalogSort;
};

export function isPriceBandKey(value: string | undefined): value is PriceBandKey {
  return PRICE_BANDS.some((band) => band.key === value);
}

export function isCatalogSort(value: string | undefined): value is CatalogSort {
  return CATALOG_SORTS.some((sort) => sort === value);
}

export function getPriceBand(key: PriceBandKey) {
  return PRICE_BANDS.find((band) => band.key === key)!;
}

/** Builds a locale-agnostic catalog URL from the current query and overrides. */
export function buildCatalogHref(
  query: CatalogQuery,
  overrides: Partial<CatalogQuery> = {}
): string {
  const next = { ...query, ...overrides };
  const params = new URLSearchParams();

  if (next.category) params.set("category", next.category);
  if (next.producer) params.set("producer", next.producer);
  if (next.region) params.set("region", next.region);
  if (next.varietal) params.set("varietal", next.varietal);
  if (next.price) params.set("price", next.price);
  if (next.sort && next.sort !== "wine-first") {
    params.set("sort", next.sort);
  }

  const search = params.toString();
  return search ? `/catalog?${search}` : "/catalog";
}

export function hasActiveFilters(query: CatalogQuery): boolean {
  return Boolean(
    query.category ||
      query.producer ||
      query.region ||
      query.varietal ||
      query.price
  );
}

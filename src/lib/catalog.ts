import "server-only";

import { getPriceBand, type CatalogQuery, type CatalogSort } from "./catalog-filters";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Read-only, public-facing data access for the storefront. These functions
 * only ever return published products, so they are safe to use from public
 * pages. Admin mutations (Milestone 5) will live in a separate layer.
 */

export type CategoryNode = {
  id: string;
  name: string;
  slug: string;
  children: CategoryNode[];
};

export type CatalogProduct = {
  id: string;
  name: string;
  producer: string | null;
  region: string | null;
  alcohol: string | null;
  bottleSize: string | null;
  price: string;
  stock: number;
  imageUrl: string | null;
  description: string | null;
  tastingNotes: string | null;
  attributes: Record<string, unknown> | null;
  category: { id: string; name: string; slug: string };
};

function normalizeAttributes(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

type ProductRow = {
  id: string;
  name: string;
  producer: string | null;
  region: string | null;
  alcohol: { toString(): string } | null;
  bottleSize: string | null;
  price: { toString(): string };
  stock: number;
  imageUrl: string | null;
  description: string | null;
  tastingNotes: string | null;
  attributes: unknown;
  category: { id: string; name: string; slug: string };
};

function mapProduct(p: ProductRow): CatalogProduct {
  return {
    id: p.id,
    name: p.name,
    producer: p.producer,
    region: p.region,
    alcohol: p.alcohol ? p.alcohol.toString() : null,
    bottleSize: p.bottleSize,
    price: p.price.toString(),
    stock: p.stock,
    imageUrl: p.imageUrl,
    description: p.description,
    tastingNotes: p.tastingNotes,
    attributes: normalizeAttributes(p.attributes),
    category: p.category,
  };
}

function hasVintage(attributes: unknown): boolean {
  if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) {
    return false;
  }
  return (attributes as Record<string, unknown>).vintage != null;
}

function getVarietal(attributes: Record<string, unknown> | null): string | null {
  const value = attributes?.varietal;
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sortProducts(
  products: CatalogProduct[],
  sort: CatalogSort = "wine-first"
): CatalogProduct[] {
  const byName = (a: CatalogProduct, b: CatalogProduct) =>
    a.name.localeCompare(b.name);

  switch (sort) {
    case "price-asc":
      return [...products].sort(
        (a, b) => Number(a.price) - Number(b.price) || byName(a, b)
      );
    case "price-desc":
      return [...products].sort(
        (a, b) => Number(b.price) - Number(a.price) || byName(a, b)
      );
    case "name-asc":
      return [...products].sort(byName);
    default:
      return [...products].sort(
        (a, b) =>
          Number(hasVintage(b.attributes)) -
            Number(hasVintage(a.attributes)) || byName(a, b)
      );
  }
}

/**
 * Returns the category tree (top-level categories with nested children).
 */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const categories = await prisma.category.findMany({
    where: { storeId: store.id },
    select: { id: true, name: true, slug: true, parentId: true },
    orderBy: { name: "asc" },
  });

  const nodes = new Map<string, CategoryNode>();
  for (const c of categories) {
    nodes.set(c.id, { id: c.id, name: c.name, slug: c.slug, children: [] });
  }

  const roots: CategoryNode[] = [];
  for (const c of categories) {
    const node = nodes.get(c.id)!;
    if (c.parentId && nodes.has(c.parentId)) {
      nodes.get(c.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function collectCategoryIds(
  categories: { id: string; parentId: string | null }[],
  rootId: string
): string[] {
  const result: string[] = [];
  const walk = (id: string) => {
    result.push(id);
    for (const c of categories) {
      if (c.parentId === id) {
        walk(c.id);
      }
    }
  };
  walk(rootId);
  return result;
}

/**
 * Returns published products for the public catalog. Category filters include
 * descendants (so "Vinos" also shows Tinto/Blanco/Rosado); producer, region and
 * price are applied in the database, and varietal is matched against the JSON
 * attribute. Sorting is wine-first unless the visitor chooses otherwise.
 */
export async function getPublishedProducts(
  query: CatalogQuery = {}
): Promise<CatalogProduct[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  let categoryIds: string[] | undefined;

  if (query.category) {
    const categories = await prisma.category.findMany({
      where: { storeId: store.id },
      select: { id: true, slug: true, parentId: true },
    });
    const target = categories.find((c) => c.slug === query.category);
    if (!target) {
      return [];
    }
    categoryIds = collectCategoryIds(categories, target.id);
  }

  const priceBand = query.price ? getPriceBand(query.price) : undefined;

  const rows = await prisma.product.findMany({
    where: {
      storeId: store.id,
      isPublished: true,
      ...(categoryIds ? { categoryId: { in: categoryIds } } : {}),
      ...(query.producer ? { producer: query.producer } : {}),
      ...(query.region ? { region: query.region } : {}),
      ...(priceBand
        ? {
            price: {
              gte: priceBand.min,
              ...(priceBand.max != null ? { lt: priceBand.max } : {}),
            },
          }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { name: "asc" },
  });

  let products = rows.map(mapProduct);

  if (query.varietal) {
    products = products.filter(
      (product) => getVarietal(product.attributes) === query.varietal
    );
  }

  return sortProducts(products, query.sort);
}

export type CatalogFacets = {
  producers: string[];
  regions: string[];
  varietals: string[];
};

/**
 * Distinct producer, region and varietal values across published products,
 * used to populate the catalog filters.
 */
export async function getCatalogFacets(): Promise<CatalogFacets> {
  const store = await getCurrentStore();
  if (!store) {
    return { producers: [], regions: [], varietals: [] };
  }

  const rows = await prisma.product.findMany({
    where: { storeId: store.id, isPublished: true },
    select: { producer: true, region: true, attributes: true },
  });

  const producers = Array.from(
    new Set(
      rows
        .map((row) => row.producer?.trim())
        .filter((value): value is string => Boolean(value))
    )
  ).sort((a, b) => a.localeCompare(b));

  const regions = Array.from(
    new Set(rows.map((row) => row.region).filter((value): value is string => Boolean(value)))
  ).sort((a, b) => a.localeCompare(b));

  const varietals = Array.from(
    new Set(
      rows
        .map((row) => getVarietal(normalizeAttributes(row.attributes)))
        .filter((value): value is string => Boolean(value))
    )
  ).sort((a, b) => a.localeCompare(b));

  return { producers, regions, varietals };
}

/**
 * Returns a small set of published products for the landing page. Wine-led
 * products (those with a vintage attribute) are preferred, then the rest of
 * the catalog fills the remaining slots.
 */
export async function getFeaturedProducts(limit = 3): Promise<CatalogProduct[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.product.findMany({
    where: { storeId: store.id, isPublished: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { name: "asc" },
  });

  const wineFirst = [...rows].sort(
    (a, b) => Number(hasVintage(b.attributes)) - Number(hasVintage(a.attributes))
  );

  return wineFirst.slice(0, limit).map(mapProduct);
}

/**
 * Returns a single published product by id, or `null` when missing or
 * unpublished.
 */
export async function getPublishedProduct(
  id: string
): Promise<CatalogProduct | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const p = await prisma.product.findFirst({
    where: { id, isPublished: true, storeId: store.id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!p) {
    return null;
  }

  return mapProduct(p);
}

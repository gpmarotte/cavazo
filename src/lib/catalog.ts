import "server-only";

import { prisma } from "./prisma";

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

/**
 * Returns the category tree (top-level categories with nested children).
 */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  const categories = await prisma.category.findMany({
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
 * Returns published products, optionally filtered to a category and all of
 * its descendants (so filtering by "Vinos" also shows Tinto/Blanco/Rosado).
 */
export async function getPublishedProducts(
  categorySlug?: string
): Promise<CatalogProduct[]> {
  let categoryIds: string[] | undefined;

  if (categorySlug) {
    const categories = await prisma.category.findMany({
      select: { id: true, slug: true, parentId: true },
    });
    const target = categories.find((c) => c.slug === categorySlug);
    if (!target) {
      return [];
    }
    categoryIds = collectCategoryIds(categories, target.id);
  }

  const rows = await prisma.product.findMany({
    where: {
      isPublished: true,
      ...(categoryIds ? { categoryId: { in: categoryIds } } : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { name: "asc" },
  });

  return rows.map((p) => ({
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
  }));
}

/**
 * Returns a single published product by id, or `null` when missing or
 * unpublished.
 */
export async function getPublishedProduct(
  id: string
): Promise<CatalogProduct | null> {
  const p = await prisma.product.findFirst({
    where: { id, isPublished: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!p) {
    return null;
  }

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

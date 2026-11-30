import "server-only";

import { prisma } from "./prisma";

/**
 * Admin-only data access. Unlike `src/lib/catalog.ts` (which only exposes
 * published products), these functions return the full catalog including
 * unpublished/inactive products. Mutations live in `src/lib/admin-actions.ts`.
 */

export type AdminCategoryOption = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
};

export type AdminCategoryListItem = AdminCategoryOption & {
  productCount: number;
};

export type AdminProduct = {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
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
  isPublished: boolean;
  updatedAt: Date;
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
  categoryId: string;
  category: { name: string; slug: string };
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
  isPublished: boolean;
  updatedAt: Date;
};

function toProduct(p: ProductRow): AdminProduct {
  return {
    id: p.id,
    name: p.name,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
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
    isPublished: p.isPublished,
    updatedAt: p.updatedAt,
  };
}

/**
 * Returns every category (flat), ordered by name.
 */
export async function getAdminCategories(): Promise<AdminCategoryOption[]> {
  return prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Returns the category master list with assigned product counts.
 */
export async function getAdminCategoryList(): Promise<AdminCategoryListItem[]> {
  const rows = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      _count: { select: { products: true } },
    },
    orderBy: { name: "asc" },
  });

  return rows.map(({ _count, ...category }) => ({
    ...category,
    productCount: _count.products,
  }));
}

/**
 * Returns a single category, or `null` when missing.
 */
export async function getAdminCategory(
  id: string
): Promise<AdminCategoryOption | null> {
  return prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, parentId: true },
  });
}

/**
 * Returns every product (published or not), newest first.
 */
export async function getAdminProducts(): Promise<AdminProduct[]> {
  const rows = await prisma.product.findMany({
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map(toProduct);
}

/**
 * Returns a single product (published or not), or `null` when missing.
 */
export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const p = await prisma.product.findUnique({
    where: { id },
    include: { category: { select: { name: true, slug: true } } },
  });

  return p ? toProduct(p) : null;
}

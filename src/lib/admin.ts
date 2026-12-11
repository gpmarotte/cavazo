import "server-only";

import type {
  AttributeField,
  AttributeSchemaMap,
  CategoryAttributeRow,
} from "./attributes";
import { getCategorySubtreeIds } from "./categories";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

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
  attributeCount: number;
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
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  return prisma.category.findMany({
    where: { storeId: store.id },
    select: { id: true, name: true, slug: true, parentId: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Returns the category master list with assigned product counts.
 */
export async function getAdminCategoryList(): Promise<AdminCategoryListItem[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.category.findMany({
    where: { storeId: store.id },
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      _count: { select: { products: true, attributes: true } },
    },
    orderBy: { name: "asc" },
  });

  return rows.map(({ _count, ...category }) => ({
    ...category,
    productCount: _count.products,
    attributeCount: _count.attributes,
  }));
}

/**
 * Attribute schemas, newest definitions last. Pass a category id to scope the
 * query to that category (used by the category edit form).
 */
export async function getAdminCategoryAttributes(
  categoryId?: string
): Promise<CategoryAttributeRow[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.categoryAttribute.findMany({
    where: { storeId: store.id, ...(categoryId ? { categoryId } : {}) },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    categoryId: row.categoryId,
    name: row.name,
    type: row.type as AttributeField["type"],
    options: row.options,
    placeholder: row.placeholder,
    position: row.position,
  }));
}

/**
 * All category attribute definitions grouped by category id. Passed to the
 * product form so it can resolve inherited fields without a client query.
 */
export async function getAdminAttributeSchemaMap(): Promise<AttributeSchemaMap> {
  const rows = await getAdminCategoryAttributes();
  const map: AttributeSchemaMap = {};
  for (const { categoryId, ...field } of rows) {
    (map[categoryId] ??= []).push(field);
  }
  return map;
}

/**
 * Returns a single category, or `null` when missing.
 */
export async function getAdminCategory(
  id: string
): Promise<AdminCategoryOption | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  return prisma.category.findFirst({
    where: { id, storeId: store.id },
    select: { id: true, name: true, slug: true, parentId: true },
  });
}

/**
 * Counts products whose stored `attributes` JSON has a non-empty value for
 * each key, across the category and every descendant (fields are inherited).
 * Used by the category form to warn before a rename or delete orphans data.
 */
export async function getCategoryAttributeUsage(
  categoryId: string
): Promise<Record<string, number>> {
  const store = await getCurrentStore();
  if (!store) {
    return {};
  }

  const categories = await prisma.category.findMany({
    where: { storeId: store.id },
    select: { id: true, parentId: true },
  });
  const subtree = [...getCategorySubtreeIds(categories, categoryId)];

  if (subtree.length === 0) {
    return {};
  }

  const products = await prisma.product.findMany({
    where: { storeId: store.id, categoryId: { in: subtree } },
    select: { attributes: true },
  });

  const usage: Record<string, number> = {};
  for (const product of products) {
    const attributes = normalizeAttributes(product.attributes);
    if (!attributes) {
      continue;
    }
    for (const [key, value] of Object.entries(attributes)) {
      if (value != null && value !== "") {
        usage[key] = (usage[key] ?? 0) + 1;
      }
    }
  }

  return usage;
}

/**
 * Returns every product (published or not), newest first.
 */
export async function getAdminProducts(): Promise<AdminProduct[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.product.findMany({
    where: { storeId: store.id },
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map(toProduct);
}

export type OrderFormProduct = {
  id: string;
  name: string;
  price: string;
  stock: number;
};

/**
 * Published products only, for the manual order form. Manual orders follow the
 * same rules as storefront orders, so drafts are never selectable.
 */
export async function getOrderFormProducts(): Promise<OrderFormProduct[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.product.findMany({
    where: { storeId: store.id, isPublished: true },
    select: { id: true, name: true, price: true, stock: true },
    orderBy: { name: "asc" },
  });

  return rows.map((row) => ({ ...row, price: row.price.toString() }));
}

/**
 * Products at or below this stock level are surfaced as "low stock" on the
 * dashboard. Stock is managed manually in v1, so this is a read-only signal.
 */
export const LOW_STOCK_THRESHOLD = 5;

export type AdminDashboardSummary = {
  totalProducts: number;
  activeProducts: number;
  pendingOrders: number;
  oldestPendingAt: Date | null;
  lowStockCount: number;
  lowStockProduct: { name: string; stock: number } | null;
  draftCount: number;
  lastEditedAt: Date | null;
};

/**
 * Aggregates the operational state the dashboard needs: orders waiting,
 * published products running low, unpublished drafts, and catalog recency.
 * Counts and targeted reads only — never the full product table.
 */
export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const store = await getCurrentStore();
  if (!store) {
    return {
      totalProducts: 0,
      activeProducts: 0,
      pendingOrders: 0,
      oldestPendingAt: null,
      lowStockCount: 0,
      lowStockProduct: null,
      draftCount: 0,
      lastEditedAt: null,
    };
  }

  const storeId = store.id;

  const [
    totalProducts,
    activeProducts,
    pendingOrders,
    oldestPending,
    lowStockCount,
    lowStockProduct,
    draftCount,
    lastEdited,
  ] = await Promise.all([
    prisma.product.count({ where: { storeId } }),
    prisma.product.count({ where: { storeId, isPublished: true } }),
    prisma.purchaseOrder.count({ where: { storeId, status: "PENDING" } }),
    prisma.purchaseOrder.findFirst({
      where: { storeId, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
    prisma.product.count({
      where: { storeId, isPublished: true, stock: { lte: LOW_STOCK_THRESHOLD } },
    }),
    prisma.product.findFirst({
      where: { storeId, isPublished: true, stock: { lte: LOW_STOCK_THRESHOLD } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      select: { name: true, stock: true },
    }),
    prisma.product.count({ where: { storeId, isPublished: false } }),
    prisma.product.findFirst({
      where: { storeId, isPublished: false },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  return {
    totalProducts,
    activeProducts,
    pendingOrders,
    oldestPendingAt: oldestPending?.createdAt ?? null,
    lowStockCount,
    lowStockProduct,
    draftCount,
    lastEditedAt: lastEdited?.updatedAt ?? null,
  };
}

export type AdminProductLookups = {
  producers: string[];
  regions: string[];
};

/**
 * Distinct producer and region values already used in this store (published or
 * not), used as autocomplete suggestions in the product form. The form still
 * accepts any free-text value.
 */
export async function getAdminProductLookups(): Promise<AdminProductLookups> {
  const store = await getCurrentStore();
  if (!store) {
    return { producers: [], regions: [] };
  }

  const rows = await prisma.product.findMany({
    where: { storeId: store.id },
    select: { producer: true, region: true },
  });

  const collect = (values: (string | null)[]) =>
    Array.from(
      new Set(
        values
          .map((value) => value?.trim())
          .filter((value): value is string => Boolean(value))
      )
    ).sort((a, b) => a.localeCompare(b));

  return {
    producers: collect(rows.map((row) => row.producer)),
    regions: collect(rows.map((row) => row.region)),
  };
}

/**
 * Returns a single product (published or not), or `null` when missing.
 */
export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const p = await prisma.product.findFirst({
    where: { id, storeId: store.id },
    include: { category: { select: { name: true, slug: true } } },
  });

  return p ? toProduct(p) : null;
}

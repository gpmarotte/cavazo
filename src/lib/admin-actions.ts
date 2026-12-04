"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";

import { getCurrentUser } from "./auth";
import { getPlanLimits } from "./billing/plans";
import { prisma } from "./prisma";
import { getCurrentStore, isStoreActive } from "./store";

/**
 * Admin product mutations. Every action re-verifies the ADMIN role against the
 * database (the Proxy is only an optimistic first line of defense) and coerces
 * the raw form values defensively — the client-side Mantine validation is not
 * trusted on its own.
 */

export type ProductInput = {
  name: string;
  categoryId: string;
  producer: string;
  region: string;
  alcohol: string; // decimal string, "" when empty
  bottleSize: string;
  price: string; // decimal string
  stock: number;
  imageUrl: string;
  description: string;
  tastingNotes: string;
  isPublished: boolean;
  attributes: Record<string, string>;
};

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function nullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseDecimal(value: string): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function sanitizeAttributes(
  attributes: Record<string, string>
): Record<string, string> | null {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(attributes)) {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      result[key] = trimmed;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

function buildData(input: ProductInput) {
  const price = parseDecimal(input.price);
  const alcohol = input.alcohol.trim() ? parseDecimal(input.alcohol) : null;
  const stock = Math.max(0, Math.floor(Number(input.stock) || 0));

  return {
    name: input.name.trim(),
    categoryId: input.categoryId,
    producer: nullable(input.producer),
    region: nullable(input.region),
    alcohol,
    bottleSize: nullable(input.bottleSize),
    price: price ?? 0,
    stock,
    imageUrl: nullable(input.imageUrl),
    description: nullable(input.description),
    tastingNotes: nullable(input.tastingNotes),
    isPublished: input.isPublished,
    attributes: sanitizeAttributes(input.attributes) ?? Prisma.JsonNull,
  };
}

/**
 * Resolves the acting admin's store, or `null` when the caller is not an admin
 * of the store resolved for this request. Actions verify against the database,
 * not the optimistic Proxy check.
 */
async function resolveAdminStore() {
  const user = await getCurrentUser();
  if (user?.role !== "STORE_ADMIN") {
    return null;
  }
  const store = await getCurrentStore();
  if (!store || user.storeId !== store.id) {
    return null;
  }
  return store;
}

export async function createProduct(input: ProductInput): Promise<ActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  if (!input.name.trim()) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (!input.categoryId) {
    return {
      ok: false,
      error: "categoryRequired",
      fieldErrors: { categoryId: "categoryRequired" },
    };
  }
  if (parseDecimal(input.price) == null) {
    return {
      ok: false,
      error: "invalidPrice",
      fieldErrors: { price: "invalidPrice" },
    };
  }
  if (input.alcohol.trim() && parseDecimal(input.alcohol) == null) {
    return {
      ok: false,
      error: "invalidAlcohol",
      fieldErrors: { alcohol: "invalidAlcohol" },
    };
  }

  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, storeId: store.id },
    select: { id: true },
  });
  if (!category) {
    return {
      ok: false,
      error: "categoryRequired",
      fieldErrors: { categoryId: "categoryRequired" },
    };
  }

  const limits = getPlanLimits(store.plan);
  const productCount = await prisma.product.count({
    where: { storeId: store.id },
  });
  if (productCount >= limits.maxProducts) {
    return { ok: false, error: "planLimitProducts" };
  }

  await prisma.product.create({
    data: { ...buildData(input), storeId: store.id },
  });

  revalidatePath("/admin/products");
  revalidatePath("/catalog");

  return { ok: true };
}

export async function updateProduct(
  id: string,
  input: ProductInput
): Promise<ActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  if (!input.name.trim()) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (!input.categoryId) {
    return {
      ok: false,
      error: "categoryRequired",
      fieldErrors: { categoryId: "categoryRequired" },
    };
  }
  if (parseDecimal(input.price) == null) {
    return {
      ok: false,
      error: "invalidPrice",
      fieldErrors: { price: "invalidPrice" },
    };
  }
  if (input.alcohol.trim() && parseDecimal(input.alcohol) == null) {
    return {
      ok: false,
      error: "invalidAlcohol",
      fieldErrors: { alcohol: "invalidAlcohol" },
    };
  }

  const existing = await prisma.product.findFirst({
    where: { id, storeId: store.id },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "productNotFound" };
  }

  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, storeId: store.id },
    select: { id: true },
  });
  if (!category) {
    return {
      ok: false,
      error: "categoryRequired",
      fieldErrors: { categoryId: "categoryRequired" },
    };
  }

  await prisma.product.update({ where: { id }, data: buildData(input) });

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${id}`);

  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const existing = await prisma.product.findFirst({
    where: { id, storeId: store.id },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "productNotFound" };
  }

  try {
    await prisma.product.delete({ where: { id } });
  } catch {
    return { ok: false, error: "productDeleteFailed" };
  }

  revalidatePath("/admin/products");
  revalidatePath("/catalog");

  return { ok: true };
}

"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";

import type { ActionResult } from "./admin-actions";
import { getCurrentUser } from "./auth";
import { getCategorySubtreeIds } from "./categories";
import { prisma } from "./prisma";

export type CategoryInput = {
  name: string;
  slug: string;
  parentId: string | null;
};

type CategoryStore = Pick<Prisma.TransactionClient, "category">;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeInput(input: CategoryInput): CategoryInput {
  return {
    name: typeof input?.name === "string" ? input.name.trim() : "",
    slug: typeof input?.slug === "string" ? input.slug.trim() : "",
    parentId:
      typeof input?.parentId === "string" && input.parentId.length > 0
        ? input.parentId
        : null,
  };
}

function validateInput(input: CategoryInput): ActionResult | null {
  if (!input.name) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (!input.slug) {
    return {
      ok: false,
      error: "slugRequired",
      fieldErrors: { slug: "slugRequired" },
    };
  }
  if (!SLUG_PATTERN.test(input.slug)) {
    const error = "invalidSlug";
    return { ok: false, error, fieldErrors: { slug: error } };
  }
  return null;
}

async function validateParent(
  db: CategoryStore,
  parentId: string | null,
  categoryId?: string
): Promise<ActionResult | null> {
  if (!parentId) {
    return null;
  }

  if (parentId === categoryId) {
    const error = "selfParent";
    return { ok: false, error, fieldErrors: { parentId: error } };
  }

  const parent = await db.category.findUnique({
    where: { id: parentId },
    select: { id: true },
  });
  if (!parent) {
    const error = "parentNotFound";
    return { ok: false, error, fieldErrors: { parentId: error } };
  }

  if (categoryId) {
    const categories = await db.category.findMany({
      select: { id: true, parentId: true },
    });
    if (getCategorySubtreeIds(categories, categoryId).has(parentId)) {
      const error = "parentDescendant";
      return { ok: false, error, fieldErrors: { parentId: error } };
    }
  }

  return null;
}

async function validateUniqueSlug(
  db: CategoryStore,
  slug: string,
  excludeId?: string
): Promise<ActionResult | null> {
  const existing = await db.category.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing && existing.id !== excludeId) {
    const error = "slugTaken";
    return { ok: false, error, fieldErrors: { slug: error } };
  }
  return null;
}

function isSlugConflict(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

function revalidateCategories(categoryId?: string) {
  revalidatePath("/admin/categories");
  revalidatePath("/catalog");
  if (categoryId) {
    revalidatePath(`/admin/categories/${categoryId}`);
  }
}

export async function createCategory(input: CategoryInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") {
    return { ok: false, error: "unauthorized" };
  }

  const data = normalizeInput(input);
  const inputError = validateInput(data);
  if (inputError) {
    return inputError;
  }

  const [parentError, slugError] = await Promise.all([
    validateParent(prisma, data.parentId),
    validateUniqueSlug(prisma, data.slug),
  ]);
  if (parentError) {
    return parentError;
  }
  if (slugError) {
    return slugError;
  }

  try {
    await prisma.category.create({ data });
  } catch (error) {
    if (isSlugConflict(error)) {
      const message = "slugTaken";
      return { ok: false, error: message, fieldErrors: { slug: message } };
    }
    throw error;
  }

  revalidateCategories();
  return { ok: true };
}

export async function updateCategory(
  id: string,
  input: CategoryInput
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") {
    return { ok: false, error: "unauthorized" };
  }

  const data = normalizeInput(input);
  const inputError = validateInput(data);
  if (inputError) {
    return inputError;
  }

  try {
    const transactionError = await prisma.$transaction(
      async (tx): Promise<ActionResult | null> => {
        // Serialize hierarchy writers so concurrent parent changes cannot each
        // validate against the old tree and jointly create a cycle.
        await tx.$executeRaw`LOCK TABLE "Category" IN SHARE ROW EXCLUSIVE MODE`;

        const existing = await tx.category.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existing) {
          return { ok: false, error: "categoryNotFound" };
        }

        const parentError = await validateParent(tx, data.parentId, id);
        if (parentError) {
          return parentError;
        }
        const slugError = await validateUniqueSlug(tx, data.slug, id);
        if (slugError) {
          return slugError;
        }

        await tx.category.update({ where: { id }, data });
        return null;
      }
    );
    if (transactionError) {
      return transactionError;
    }
  } catch (error) {
    if (isSlugConflict(error)) {
      const message = "slugTaken";
      return { ok: false, error: message, fieldErrors: { slug: message } };
    }
    throw error;
  }

  revalidateCategories(id);
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") {
    return { ok: false, error: "unauthorized" };
  }

  const category = await prisma.category.findUnique({
    where: { id },
    select: { _count: { select: { products: true } } },
  });
  if (!category) {
    return { ok: false, error: "categoryNotFound" };
  }
  if (category._count.products > 0) {
    return {
      ok: false,
      error: "categoryHasProducts",
    };
  }

  try {
    // The schema's onDelete: SetNull makes direct children top-level categories.
    await prisma.category.delete({ where: { id } });
  } catch {
    return {
      ok: false,
      error: "categoryDeleteFailed",
    };
  }

  revalidateCategories();
  return { ok: true };
}

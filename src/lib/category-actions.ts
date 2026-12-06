"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";

import type { ActionResult } from "./admin-actions";
import { getCurrentUser } from "./auth";
import { getCategorySubtreeIds } from "./categories";
import { prisma } from "./prisma";
import { DEFAULT_STORE_SLUG, getCurrentStore } from "./store";

export type CategoryAttributeInput = {
  /** JSON key stored in `Product.attributes`. */
  name: string;
  type: "TEXT" | "SELECT";
  options: string[];
  placeholder: string | null;
  position: number;
};

export type CategoryInput = {
  name: string;
  slug: string;
  parentId: string | null;
  attributes: CategoryAttributeInput[];
};

type CategoryStore = Pick<Prisma.TransactionClient, "category">;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ATTRIBUTE_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
const MAX_ATTRIBUTES = 30;

function normalizeAttributes(value: unknown): CategoryAttributeInput[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.slice(0, MAX_ATTRIBUTES).map((entry, position) => {
    const e =
      entry && typeof entry === "object"
        ? (entry as Record<string, unknown>)
        : {};
    const name = typeof e.name === "string" ? e.name.trim().toLowerCase() : "";
    const type = e.type === "SELECT" ? "SELECT" : "TEXT";
    const options =
      type === "SELECT" && Array.isArray(e.options)
        ? [
            ...new Set(
              e.options
                .map((option) => (typeof option === "string" ? option.trim() : ""))
                .filter(Boolean)
            ),
          ]
        : [];
    const placeholder =
      typeof e.placeholder === "string" && e.placeholder.trim().length > 0
        ? e.placeholder.trim()
        : null;

    return { name, type, options, placeholder, position };
  });
}

function normalizeInput(input: CategoryInput): CategoryInput {
  return {
    name: typeof input?.name === "string" ? input.name.trim() : "",
    slug: typeof input?.slug === "string" ? input.slug.trim() : "",
    parentId:
      typeof input?.parentId === "string" && input.parentId.length > 0
        ? input.parentId
        : null,
    attributes: normalizeAttributes(input?.attributes),
  };
}

function validateAttributes(
  attributes: CategoryAttributeInput[]
): ActionResult | null {
  const seen = new Set<string>();
  const fieldErrors: Record<string, string> = {};

  for (const [index, attribute] of attributes.entries()) {
    const path = `attributes.${index}.name`;

    if (!attribute.name) {
      fieldErrors[path] = "attributeNameRequired";
    } else if (!ATTRIBUTE_NAME_PATTERN.test(attribute.name)) {
      fieldErrors[path] = "invalidAttributeName";
    } else if (seen.has(attribute.name)) {
      fieldErrors[path] = "attributeNameTaken";
    } else {
      seen.add(attribute.name);
    }

    if (attribute.type === "SELECT" && attribute.options.length === 0) {
      fieldErrors[`attributes.${index}.options`] = "attributeOptionsRequired";
    }
  }

  const keys = Object.keys(fieldErrors);
  if (keys.length === 0) {
    return null;
  }

  return {
    ok: false,
    error: fieldErrors[keys[0]],
    fieldErrors,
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
  return validateAttributes(input.attributes);
}

async function validateParent(
  db: CategoryStore,
  storeId: string,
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

  const parent = await db.category.findFirst({
    where: { id: parentId, storeId },
    select: { id: true },
  });
  if (!parent) {
    const error = "parentNotFound";
    return { ok: false, error, fieldErrors: { parentId: error } };
  }

  if (categoryId) {
    const categories = await db.category.findMany({
      where: { storeId },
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
  storeId: string,
  slug: string,
  excludeId?: string
): Promise<ActionResult | null> {
  const existing = await db.category.findFirst({
    where: { slug, storeId },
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
  revalidatePath("/admin/products");
  revalidatePath("/admin/products/new");
  revalidatePath("/catalog");
  if (categoryId) {
    revalidatePath(`/admin/categories/${categoryId}`);
  }
}

export async function createCategory(input: CategoryInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const data = normalizeInput(input);
  const inputError = validateInput(data);
  if (inputError) {
    return inputError;
  }

  const [parentError, slugError] = await Promise.all([
    validateParent(prisma, store.id, data.parentId),
    validateUniqueSlug(prisma, store.id, data.slug),
  ]);
  if (parentError) {
    return parentError;
  }
  if (slugError) {
    return slugError;
  }

  try {
    const { attributes, ...categoryData } = data;
    await prisma.category.create({
      data: {
        ...categoryData,
        storeId: store.id,
        ...(attributes.length > 0
          ? {
              attributes: {
                create: attributes.map((attribute) => ({
                  ...attribute,
                  storeId: store.id,
                })),
              },
            }
          : {}),
      },
    });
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
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const data = normalizeInput(input);
  const inputError = validateInput(data);
  if (inputError) {
    return inputError;
  }

  const { attributes, ...categoryData } = data;

  try {
    const transactionError = await prisma.$transaction(
      async (tx): Promise<ActionResult | null> => {
        // Serialize hierarchy writers so concurrent parent changes cannot each
        // validate against the old tree and jointly create a cycle.
        await tx.$executeRaw`LOCK TABLE "Category" IN SHARE ROW EXCLUSIVE MODE`;

        const existing = await tx.category.findFirst({
          where: { id, storeId: store.id },
          select: { id: true },
        });
        if (!existing) {
          return { ok: false, error: "categoryNotFound" };
        }

        const parentError = await validateParent(tx, store.id, data.parentId, id);
        if (parentError) {
          return parentError;
        }
        const slugError = await validateUniqueSlug(tx, store.id, data.slug, id);
        if (slugError) {
          return slugError;
        }

        await tx.category.update({ where: { id }, data: categoryData });

        const names = attributes.map((attribute) => attribute.name);
        if (names.length === 0) {
          await tx.categoryAttribute.deleteMany({ where: { categoryId: id } });
        } else {
          await tx.categoryAttribute.deleteMany({
            where: { categoryId: id, name: { notIn: names } },
          });
        }

        for (const attribute of attributes) {
          await tx.categoryAttribute.upsert({
            where: {
              categoryId_name: { categoryId: id, name: attribute.name },
            },
            update: {
              type: attribute.type,
              options: attribute.options,
              placeholder: attribute.placeholder,
              position: attribute.position,
            },
            create: { categoryId: id, storeId: store.id, ...attribute },
          });
        }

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
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const category = await prisma.category.findFirst({
    where: { id, storeId: store.id },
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

export type CopyDemoCategoriesResult =
  | { ok: true; categoryCount: number; attributeCount: number }
  | { ok: false; error: string };

/**
 * Seeds an empty store's catalog from the demo store: copies the category tree
 * (parent/child structure included) and each category's attribute schema,
 * scoped to the requesting store. Refuses to run when the store already has
 * categories, so repeated clicks cannot duplicate the samples.
 */
export async function copyDemoCategories(): Promise<CopyDemoCategoriesResult> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const source = await prisma.store.findUnique({
    where: { slug: DEFAULT_STORE_SLUG },
    select: { id: true },
  });
  if (!source || source.id === store.id) {
    return { ok: false, error: "demoCategoriesUnavailable" };
  }

  const [sourceCategories, sourceAttributes] = await Promise.all([
    prisma.category.findMany({
      where: { storeId: source.id },
      select: { id: true, name: true, slug: true, parentId: true },
    }),
    prisma.categoryAttribute.findMany({
      where: { storeId: source.id },
      select: {
        categoryId: true,
        name: true,
        type: true,
        options: true,
        placeholder: true,
        position: true,
      },
    }),
  ]);
  if (sourceCategories.length === 0) {
    return { ok: false, error: "demoCategoriesUnavailable" };
  }

  try {
    const counts = await prisma.$transaction(async (tx) => {
      // Serialize hierarchy writers while we check and insert.
      await tx.$executeRaw`LOCK TABLE "Category" IN SHARE ROW EXCLUSIVE MODE`;

      const existing = await tx.category.count({ where: { storeId: store.id } });
      if (existing > 0) {
        return null;
      }

      // Insert parents before their children, remapping ids to the new store.
      const idMap = new Map<string, string>();
      let pending = sourceCategories;
      while (pending.length > 0) {
        const ready = pending.filter(
          (category) => !category.parentId || idMap.has(category.parentId)
        );
        if (ready.length === 0) {
          throw new Error("Unordered demo category tree");
        }

        for (const category of ready) {
          const created = await tx.category.create({
            data: {
              storeId: store.id,
              name: category.name,
              slug: category.slug,
              parentId: category.parentId
                ? idMap.get(category.parentId) ?? null
                : null,
            },
            select: { id: true },
          });
          idMap.set(category.id, created.id);
        }

        pending = pending.filter((category) => !ready.includes(category));
      }

      const attributes = sourceAttributes.flatMap((attribute) => {
        const categoryId = idMap.get(attribute.categoryId);
        return categoryId ? [{ ...attribute, categoryId, storeId: store.id }] : [];
      });
      for (const attribute of attributes) {
        await tx.categoryAttribute.create({ data: attribute });
      }

      return {
        categoryCount: sourceCategories.length,
        attributeCount: attributes.length,
      };
    });

    if (!counts) {
      return { ok: false, error: "categoriesNotEmpty" };
    }

    revalidateCategories();
    return { ok: true, ...counts };
  } catch {
    return { ok: false, error: "categoryCopyFailed" };
  }
}

"use server";

import { revalidatePath } from "next/cache";

import type { SupplierOrderStatus } from "@/generated/prisma/enums";

import { getCurrentUser } from "./auth";
import { prisma } from "./prisma";
import { getCurrentStore, isStoreActive } from "./store";
import { normalizeSupplierOrderItems } from "./supplier-orders";

/**
 * Supplier purchase-order mutations. Orders follow a strict lifecycle:
 * DRAFT → ORDERED → RECEIVED, or CANCELLED from either open state. Only drafts
 * can be edited or deleted; RECEIVED and CANCELLED are final.
 */

export type PurchaseOrderLineInput = {
  productId: string;
  qty: number;
};

export type PurchaseOrderInput = {
  supplierId: string;
  reference: string;
  expectedAt: string;
  notes: string;
  items: PurchaseOrderLineInput[];
};

export type PurchaseOrderError = {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string | number>;
};

export type PurchaseOrderActionResult =
  | { ok: true; orderId: string }
  | PurchaseOrderError;

export type PurchaseOrderStatusResult = { ok: true } | PurchaseOrderError;

const TRANSITIONS: Record<SupplierOrderStatus, SupplierOrderStatus[]> = {
  DRAFT: ["ORDERED", "CANCELLED"],
  ORDERED: ["RECEIVED", "CANCELLED"],
  RECEIVED: [],
  CANCELLED: [],
};

const MAX_REFERENCE_LENGTH = 100;
const MAX_NOTES_LENGTH = 2000;

class MissingProductError extends Error {
  constructor(readonly productName: string) {
    super(`Product ${productName} no longer exists`);
    this.name = "MissingProductError";
  }
}

class StatusChangedError extends Error {
  constructor() {
    super("Purchase order status changed");
    this.name = "StatusChangedError";
  }
}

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

function parseOptionalDate(value: string): Date | null | undefined {
  const raw = value.trim();
  if (!raw) {
    return null;
  }

  // `type="date"` submits YYYY-MM-DD. Parse it at local noon so it does not
  // shift to the previous day when rendered in a negative UTC offset.
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day, 12);
    const valid =
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;
    return valid ? date : undefined;
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

type PreparedLines = {
  items: {
    productId: string;
    name: string;
    qty: number;
  }[];
};

async function prepareLines(
  storeId: string,
  items: PurchaseOrderLineInput[]
): Promise<{ ok: true; data: PreparedLines } | { ok: false; error: string }> {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "purchaseItemsRequired" };
  }

  const seen = new Set<string>();
  const quantities = new Map<string, number>();

  for (const line of items) {
    const productId = line?.productId?.trim();
    const qty = Math.floor(Number(line?.qty));

    if (!productId || !Number.isFinite(qty) || qty < 1) {
      return { ok: false, error: "invalidPurchaseItems" };
    }
    if (seen.has(productId)) {
      return { ok: false, error: "duplicatePurchaseProducts" };
    }
    seen.add(productId);
    quantities.set(productId, qty);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] }, storeId },
    select: { id: true, name: true },
  });

  if (products.length !== quantities.size) {
    return { ok: false, error: "itemsUnavailable" };
  }

  const snapshot = products.map((product) => ({
    productId: product.id,
    name: product.name,
    qty: quantities.get(product.id)!,
  }));

  return { ok: true, data: { items: snapshot } };
}

async function validate(
  storeId: string,
  input: PurchaseOrderInput
): Promise<PurchaseOrderError | null> {
  if (!input.supplierId?.trim()) {
    return {
      ok: false,
      error: "supplierRequired",
      fieldErrors: { supplierId: "supplierRequired" },
    };
  }

  const supplier = await prisma.supplier.findFirst({
    where: { id: input.supplierId, storeId },
    select: { id: true },
  });
  if (!supplier) {
    return {
      ok: false,
      error: "supplierNotFound",
      fieldErrors: { supplierId: "supplierNotFound" },
    };
  }

  if (input.reference.trim().length > MAX_REFERENCE_LENGTH) {
    return {
      ok: false,
      error: "textTooLong",
      fieldErrors: { reference: "textTooLong" },
    };
  }
  if (input.notes.trim().length > MAX_NOTES_LENGTH) {
    return {
      ok: false,
      error: "textTooLong",
      fieldErrors: { notes: "textTooLong" },
    };
  }

  if (parseOptionalDate(input.expectedAt) === undefined) {
    return {
      ok: false,
      error: "invalidDate",
      fieldErrors: { expectedAt: "invalidDate" },
    };
  }

  return null;
}

export async function createPurchaseOrder(
  input: PurchaseOrderInput
): Promise<PurchaseOrderActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const invalid = await validate(store.id, input);
  if (invalid) {
    return invalid;
  }

  const prepared = await prepareLines(store.id, input.items);
  if (!prepared.ok) {
    return prepared;
  }

  const order = await prisma.supplierOrder.create({
    data: {
      storeId: store.id,
      supplierId: input.supplierId,
      status: "DRAFT",
      reference: input.reference.trim() || null,
      expectedAt: parseOptionalDate(input.expectedAt) ?? null,
      notes: input.notes.trim() || null,
      items: prepared.data.items,
    },
    select: { id: true },
  });

  revalidatePath("/admin/purchases");

  return { ok: true, orderId: order.id };
}

export async function updatePurchaseOrder(
  id: string,
  input: PurchaseOrderInput
): Promise<PurchaseOrderActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const existing = await prisma.supplierOrder.findFirst({
    where: { id, storeId: store.id },
    select: { id: true, status: true },
  });
  if (!existing) {
    return { ok: false, error: "purchaseOrderNotFound" };
  }
  if (existing.status !== "DRAFT") {
    return { ok: false, error: "purchaseOrderLocked" };
  }

  const invalid = await validate(store.id, input);
  if (invalid) {
    return invalid;
  }

  const prepared = await prepareLines(store.id, input.items);
  if (!prepared.ok) {
    return prepared;
  }

  await prisma.supplierOrder.update({
    where: { id },
    data: {
      supplierId: input.supplierId,
      reference: input.reference.trim() || null,
      expectedAt: parseOptionalDate(input.expectedAt) ?? null,
      notes: input.notes.trim() || null,
      items: prepared.data.items,
    },
  });

  revalidatePath("/admin/purchases");
  revalidatePath(`/admin/purchases/${id}`);

  return { ok: true, orderId: id };
}

export async function updatePurchaseOrderStatus(
  id: string,
  status: SupplierOrderStatus
): Promise<PurchaseOrderStatusResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }

  const existing = await prisma.supplierOrder.findFirst({
    where: { id, storeId: store.id },
  });
  if (!existing) {
    return { ok: false, error: "purchaseOrderNotFound" };
  }

  if (!TRANSITIONS[existing.status].includes(status)) {
    return { ok: false, error: "invalidStatusTransition" };
  }

  if (status === "RECEIVED") {
    const items = normalizeSupplierOrderItems(existing.items);

    try {
      await prisma.$transaction(async (tx) => {
        // Claim the transition first so two concurrent receives cannot both
        // increment stock.
        const claimed = await tx.supplierOrder.updateMany({
          where: { id, storeId: store.id, status: existing.status },
          data: { status, receivedAt: new Date() },
        });
        if (claimed.count === 0) {
          throw new StatusChangedError();
        }

        for (const item of items) {
          if (!item.productId) {
            continue;
          }
          const updated = await tx.product.updateMany({
            where: { id: item.productId, storeId: store.id },
            data: { stock: { increment: item.qty } },
          });
          if (updated.count === 0) {
            throw new MissingProductError(item.name);
          }
        }
      });
    } catch (error) {
      if (error instanceof MissingProductError) {
        return {
          ok: false,
          error: "purchaseProductMissing",
          values: { product: error.productName },
        };
      }
      if (error instanceof StatusChangedError) {
        return { ok: false, error: "invalidStatusTransition" };
      }
      throw error;
    }

    revalidatePath("/admin/products");
    revalidatePath("/catalog");
  } else {
    const updated = await prisma.supplierOrder.updateMany({
      where: { id, storeId: store.id, status: existing.status },
      data: {
        status,
        ...(status === "ORDERED" ? { orderedAt: new Date() } : {}),
      },
    });
    if (updated.count === 0) {
      return { ok: false, error: "invalidStatusTransition" };
    }
  }

  revalidatePath("/admin/purchases");
  revalidatePath(`/admin/purchases/${id}`);

  return { ok: true };
}

export async function deletePurchaseOrder(
  id: string
): Promise<PurchaseOrderStatusResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }

  const existing = await prisma.supplierOrder.findFirst({
    where: { id, storeId: store.id },
    select: { id: true, status: true },
  });
  if (!existing) {
    return { ok: false, error: "purchaseOrderNotFound" };
  }
  if (existing.status !== "DRAFT") {
    return { ok: false, error: "purchaseOrderLocked" };
  }

  await prisma.supplierOrder.delete({ where: { id } });

  revalidatePath("/admin/purchases");

  return { ok: true };
}

"use server";

import { revalidatePath } from "next/cache";

import type { OrderStatus } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";

import { getCurrentUser } from "./auth";
import { prisma } from "./prisma";
import { getCurrentStore, isStoreActive } from "./store";

/**
 * Purchase-order mutations. Every action re-verifies the caller against the
 * database — `createOrder` accepts any authenticated user, `updateOrderStatus`
 * requires ADMIN (the Proxy is only the first line of defense).
 */

export type OrderActionResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string };

export type CartLineInput = {
  productId: string;
  qty: number;
};

const VALID_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "FULFILLED",
  "CANCELLED",
];

/**
 * Converts the submitted cart lines into a `PurchaseOrder`. Prices are looked
 * up from the database (the client-supplied amounts are ignored), and the item
 * snapshot (name + unit price + qty) is persisted so the order reads correctly
 * even if a product later changes. Only published products can be ordered.
 */
export async function createOrder(
  items: CartLineInput[]
): Promise<OrderActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "signInRequired" };
  }

  const store = await getCurrentStore();
  if (!store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "cartEmpty" };
  }

  // Validate and merge duplicate lines by product id.
  const quantities = new Map<string, number>();
  for (const line of items) {
    const qty = Math.floor(Number(line?.qty));
    if (!line?.productId || !Number.isFinite(qty) || qty < 1) {
      return { ok: false, error: "invalidCartItems" };
    }
    quantities.set(
      line.productId,
      (quantities.get(line.productId) ?? 0) + qty
    );
  }

  const productIds = [...quantities.keys()];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isPublished: true, storeId: store.id },
    select: { id: true, name: true, price: true },
  });

  if (products.length !== productIds.length) {
    return { ok: false, error: "itemsUnavailable" };
  }

  const snapshot = products.map((product) => ({
    productId: product.id,
    name: product.name,
    unitPrice: product.price.toString(),
    qty: quantities.get(product.id) ?? 0,
  }));

  // Compute the total in integer cents to avoid floating-point drift.
  const totalCents = products.reduce((acc, product) => {
    const cents = Math.round(Number(product.price) * 100);
    return acc + cents * (quantities.get(product.id) ?? 0);
  }, 0);

  const order = await prisma.purchaseOrder.create({
    data: {
      userId: user.id,
      storeId: store.id,
      status: "PENDING",
      items: snapshot as Prisma.InputJsonValue,
      total: (totalCents / 100).toFixed(2),
    },
  });

  revalidatePath("/orders");
  revalidatePath("/admin/orders");

  return { ok: true, orderId: order.id };
}

/**
 * Updates an order's status (admin only).
 */
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  if (!VALID_STATUSES.includes(status)) {
    return { ok: false, error: "invalidStatus" };
  }

  const existing = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, storeId: store.id },
  });
  if (!existing) {
    return { ok: false, error: "orderNotFound" };
  }

  await prisma.purchaseOrder.update({
    where: { id: orderId },
    data: { status },
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);

  return { ok: true };
}

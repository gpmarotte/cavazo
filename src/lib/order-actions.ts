"use server";

import { revalidatePath } from "next/cache";

import type { OrderStatus } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";
import { routing } from "@/i18n/routing";

import { getCurrentUser } from "./auth";
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from "./email";
import { normalizeOrderItems } from "./orders";
import { prisma } from "./prisma";
import {
  getBrandName,
  getCurrentStore,
  getStoreBaseUrl,
  getStoreCurrency,
  isStoreActive,
} from "./store";

/**
 * Purchase-order mutations. Every action re-verifies the caller against the
 * database — `createOrder` accepts any authenticated user, `updateOrderStatus`
 * requires ADMIN (the Proxy is only the first line of defense).
 */

export type OrderActionError = {
  ok: false;
  error: string;
  /** Values interpolated into the translated error message. */
  values?: Record<string, string | number>;
};

export type OrderActionResult =
  | { ok: true; orderId: string }
  | OrderActionError;

export type CartLineInput = {
  productId: string;
  qty: number;
};

class InsufficientStockError extends Error {
  constructor(
    readonly productId: string,
    readonly productName: string,
    readonly needed: number
  ) {
    super(`Not enough stock for ${productName}`);
    this.name = "InsufficientStockError";
  }
}

const VALID_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "FULFILLED",
  "CANCELLED",
];

type OrderSnapshotLine = {
  productId: string;
  name: string;
  unitPrice: string;
  qty: number;
};

type PreparedOrder =
  | { ok: true; snapshot: OrderSnapshotLine[]; total: string }
  | { ok: false; error: string };

/**
 * Validates the submitted lines, merges duplicates by product id, looks up
 * prices from the database (client-supplied amounts are ignored), and builds
 * the persisted item snapshot. Only published products in the active store can
 * be ordered.
 */
async function prepareOrder(
  storeId: string,
  items: CartLineInput[]
): Promise<PreparedOrder> {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "cartEmpty" };
  }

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
    where: { id: { in: productIds }, isPublished: true, storeId },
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

  return { ok: true, snapshot, total: (totalCents / 100).toFixed(2) };
}

/**
 * Places an order for the signed-in customer from their cart lines.
 */
export async function createOrder(
  items: CartLineInput[],
  locale: string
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

  const prepared = await prepareOrder(store.id, items);
  if (!prepared.ok) {
    return prepared;
  }

  const order = await prisma.purchaseOrder.create({
    data: {
      userId: user.id,
      storeId: store.id,
      status: "PENDING",
      items: prepared.snapshot as Prisma.InputJsonValue,
      total: prepared.total,
    },
  });

  await notifyCustomer(
    async (base) =>
      sendOrderConfirmationEmail({
        ...base,
        to: user.email,
        name: user.name ?? user.email,
        items: prepared.snapshot.map((line) => ({
          name: line.name,
          qty: line.qty,
        })),
        total: prepared.total,
      }),
    order.id,
    locale
  );

  revalidatePath("/orders");
  revalidatePath("/admin/orders");

  return { ok: true, orderId: order.id };
}

/**
 * Places an order on behalf of another account (admin only). Used by the admin
 * "new order" form. The customer must belong to the current store, and the
 * confirmation email still goes to them. Store activity is not required here:
 * an admin may record an order while the storefront is paused.
 */
export async function createOrderForUser(
  customerId: string,
  items: CartLineInput[],
  locale: string
): Promise<OrderActionResult> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  if (!customerId) {
    return { ok: false, error: "customerRequired" };
  }

  const customer = await prisma.user.findFirst({
    where: { id: customerId, storeId: store.id },
    select: { id: true, email: true, name: true },
  });
  if (!customer) {
    return { ok: false, error: "customerNotFound" };
  }

  const prepared = await prepareOrder(store.id, items);
  if (!prepared.ok) {
    return prepared;
  }

  const order = await prisma.purchaseOrder.create({
    data: {
      userId: customer.id,
      storeId: store.id,
      status: "PENDING",
      items: prepared.snapshot as Prisma.InputJsonValue,
      total: prepared.total,
    },
  });

  if (customer.email) {
    await notifyCustomer(
      async (base) =>
        sendOrderConfirmationEmail({
          ...base,
          to: customer.email,
          name: customer.name ?? customer.email,
          items: prepared.snapshot.map((line) => ({
            name: line.name,
            qty: line.qty,
          })),
          total: prepared.total,
        }),
      order.id,
      locale
    );
  }

  revalidatePath("/admin/orders");
  revalidatePath("/orders");

  return { ok: true, orderId: order.id };
}

/**
 * Builds the shared email fields for an order and sends one message. Email is
 * best-effort: a delivery failure is logged and never fails the order action.
 */
async function notifyCustomer(
  send: (base: {
    locale: string;
    brandName: string;
    orderNumber: string;
    orderUrl: string;
    currency: string;
  }) => Promise<unknown>,
  orderId: string,
  requestedLocale: string
): Promise<void> {
  try {
    const locale = routing.locales.includes(requestedLocale as "en")
      ? requestedLocale
      : routing.defaultLocale;
    const [brandName, baseUrl, currency] = await Promise.all([
      getBrandName(),
      getStoreBaseUrl(),
      getStoreCurrency(),
    ]);
    await send({
      locale,
      brandName,
      orderNumber: orderId.slice(-8).toUpperCase(),
      orderUrl: `${baseUrl}/${locale}/orders/${orderId}`,
      currency,
    });
  } catch (error) {
    console.error("[orders] Failed to send order email:", error);
  }
}

/**
 * Updates an order's status (admin only). Moving an order into FULFILLED
 * checks every line against current stock inside a transaction; if any product
 * is short the whole transition is rolled back and the current status is kept.
 * On success the ordered quantities are deducted from stock.
 */
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  locale: string
): Promise<{ ok: true } | OrderActionError> {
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
    include: { user: { select: { email: true, name: true } } },
  });
  if (!existing) {
    return { ok: false, error: "orderNotFound" };
  }

  // Fulfillment is final: once stock has been deducted the order cannot move
  // back to another status. Re-submitting FULFILLED stays a harmless no-op.
  if (existing.status === "FULFILLED" && status !== "FULFILLED") {
    return { ok: false, error: "orderAlreadyFulfilled" };
  }

  const fulfill = status === "FULFILLED" && existing.status !== "FULFILLED";

  if (fulfill) {
    // Merge lines by product id so an order with repeated products is checked
    // (and deducted) as a single quantity.
    const quantities = new Map<string, { name: string; qty: number }>();
    for (const item of normalizeOrderItems(existing.items)) {
      const current = quantities.get(item.productId);
      quantities.set(item.productId, {
        name: item.name,
        qty: (current?.qty ?? 0) + item.qty,
      });
    }

    try {
      await prisma.$transaction(async (tx) => {
        for (const [productId, line] of quantities) {
          // Conditional decrement: fails when the product no longer exists or
          // does not have enough stock, rolling back the whole transaction.
          const updated = await tx.product.updateMany({
            where: {
              id: productId,
              storeId: store.id,
              stock: { gte: line.qty },
            },
            data: { stock: { decrement: line.qty } },
          });

          if (updated.count === 0) {
            throw new InsufficientStockError(productId, line.name, line.qty);
          }
        }

        await tx.purchaseOrder.update({
          where: { id: orderId },
          data: { status },
        });
      });
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        const product = await prisma.product.findFirst({
          where: { id: error.productId, storeId: store.id },
          select: { stock: true },
        });
        return {
          ok: false,
          error: "insufficientStock",
          values: {
            product: error.productName,
            available: product?.stock ?? 0,
            needed: error.needed,
          },
        };
      }
      throw error;
    }
  } else {
    await prisma.purchaseOrder.update({
      where: { id: orderId },
      data: { status },
    });
  }

  if (existing.status !== status) {
    await notifyCustomer(async (base) =>
      sendOrderStatusEmail({
        ...base,
        to: existing.user.email,
        name: existing.user.name ?? existing.user.email,
        status,
      }),
      orderId,
      locale
    );
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);

  return { ok: true };
}

/**
 * Permanently deletes an order (admin only). Orders are not tied to stock, so
 * nothing else needs to be reverted.
 */
export async function deleteOrder(
  orderId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const existing = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, storeId: store.id },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "orderNotFound" };
  }

  await prisma.purchaseOrder.delete({ where: { id: orderId } });

  revalidatePath("/admin/orders");
  revalidatePath("/orders");

  return { ok: true };
}

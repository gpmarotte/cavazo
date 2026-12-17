import "server-only";

import type { OrderStatus } from "@/generated/prisma/enums";

import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Read-only access for purchase orders. Customer reads are always scoped to
 * the current user by callers (via `userId`); admin reads return all orders.
 * Mutations live in `src/lib/order-actions.ts`.
 */

export type OrderItem = {
  productId: string;
  name: string;
  unitPrice: string; // decimal string
  qty: number;
};

export type OrderSummary = {
  id: string;
  status: OrderStatus;
  items: OrderItem[];
  itemCount: number;
  total: string; // decimal string
  createdAt: Date;
  updatedAt: Date;
};

export type OrderCustomer = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  whatsappUrl: string | null;
  taxId: string | null;
  address: string | null;
  country: string | null;
  website: string | null;
  paymentTerms: string | null;
  notes: string | null;
};

export type AdminOrderSummary = OrderSummary & {
  user: OrderCustomer;
};

export type AdminOrderDetail = AdminOrderSummary & {
  /** Current stock per product id; products no longer in the catalog are absent. */
  stockByProductId: Record<string, number>;
};

/**
 * Normalizes the persisted `items` JSON snapshot. Shared with the order actions
 * so validation and stock checks read the same lines as the detail views.
 */
export function normalizeOrderItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: OrderItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const e = entry as Record<string, unknown>;
    const productId = typeof e.productId === "string" ? e.productId : "";
    const name = typeof e.name === "string" ? e.name : "";
    const unitPrice =
      typeof e.unitPrice === "string"
        ? e.unitPrice
        : typeof e.unitPrice === "number"
          ? String(e.unitPrice)
          : "0";
    const qty = typeof e.qty === "number" ? e.qty : Number(e.qty);

    if (!productId || !name || !Number.isFinite(qty) || qty <= 0) {
      continue;
    }

    result.push({ productId, name, unitPrice, qty: Math.floor(qty) });
  }

  return result;
}

type OrderRow = {
  id: string;
  status: OrderStatus;
  items: unknown;
  total: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
};

const orderCustomerSelect = {
  id: true,
  email: true,
  name: true,
  phone: true,
  whatsappUrl: true,
  taxId: true,
  address: true,
  country: true,
  website: true,
  paymentTerms: true,
  notes: true,
} as const;

function toSummary(order: OrderRow): OrderSummary {
  const items = normalizeOrderItems(order.items);
  return {
    id: order.id,
    status: order.status,
    items,
    itemCount: items.reduce((acc, item) => acc + item.qty, 0),
    total: order.total.toString(),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

/**
 * Returns the current user's orders, newest first.
 */
export async function getUserOrders(userId: string): Promise<OrderSummary[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.purchaseOrder.findMany({
    where: { userId, storeId: store.id },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toSummary);
}

/**
 * Returns a single order, scoped to the current user, or `null`.
 */
export async function getOrderForUser(
  userId: string,
  orderId: string
): Promise<OrderSummary | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const row = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, userId, storeId: store.id },
  });
  return row ? toSummary(row) : null;
}

/**
 * Returns all orders (admin), newest first, including the owning customer.
 */
export async function getAllOrders(): Promise<AdminOrderSummary[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.purchaseOrder.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    include: { user: { select: orderCustomerSelect } },
  });
  return rows.map((row) => ({ ...toSummary(row), user: row.user }));
}

/**
 * Returns a single order with its customer's full profile for the delivery
 * note. Pass `userId` to scope the lookup to that customer; omit it for admin
 * access.
 */
export async function getOrderForDeliveryNote(
  orderId: string,
  userId?: string
): Promise<AdminOrderSummary | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const row = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, storeId: store.id, ...(userId ? { userId } : {}) },
    include: { user: { select: orderCustomerSelect } },
  });
  return row ? { ...toSummary(row), user: row.user } : null;
}

/**
 * Returns a single order with its customer and the current stock for each
 * product, so the detail view can flag lines that cannot be fulfilled.
 */
export async function getAdminOrder(
  orderId: string
): Promise<AdminOrderDetail | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const row = await prisma.purchaseOrder.findFirst({
    where: { id: orderId, storeId: store.id },
    include: { user: { select: orderCustomerSelect } },
  });
  if (!row) {
    return null;
  }

  const summary = toSummary(row);
  const products = summary.items.length
    ? await prisma.product.findMany({
        where: {
          id: { in: summary.items.map((item) => item.productId) },
          storeId: store.id,
        },
        select: { id: true, stock: true },
      })
    : [];

  return {
    ...summary,
    user: row.user,
    stockByProductId: Object.fromEntries(
      products.map((product) => [product.id, product.stock])
    ),
  };
}

import "server-only";

import type { SupplierOrderStatus } from "@/generated/prisma/enums";

import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Read-only access for supplier purchase orders. Mutations live in
 * `src/lib/supplier-order-actions.ts`.
 */

export type SupplierOrderItem = {
  productId: string | null;
  name: string;
  qty: number;
};

export type SupplierOrderSummary = {
  id: string;
  status: SupplierOrderStatus;
  reference: string | null;
  items: SupplierOrderItem[];
  itemCount: number;
  orderedAt: Date | null;
  expectedAt: Date | null;
  receivedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  supplier: { id: string; name: string };
};

/**
 * Normalizes the persisted `items` JSON snapshot. Shared with the purchase
 * order actions when receiving stock.
 */
export function normalizeSupplierOrderItems(
  value: unknown
): SupplierOrderItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: SupplierOrderItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const e = entry as Record<string, unknown>;
    const productId =
      typeof e.productId === "string" && e.productId ? e.productId : null;
    const name = typeof e.name === "string" ? e.name : "";
    const qty = Math.floor(Number(e.qty));

    if (!name || !Number.isFinite(qty) || qty <= 0) {
      continue;
    }

    result.push({ productId, name, qty });
  }

  return result;
}

type SupplierOrderRow = {
  id: string;
  status: SupplierOrderStatus;
  reference: string | null;
  items: unknown;
  orderedAt: Date | null;
  expectedAt: Date | null;
  receivedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  supplier: { id: string; name: string };
};

function toSummary(order: SupplierOrderRow): SupplierOrderSummary {
  const items = normalizeSupplierOrderItems(order.items);
  return {
    id: order.id,
    status: order.status,
    reference: order.reference,
    items,
    itemCount: items.reduce((acc, item) => acc + item.qty, 0),
    orderedAt: order.orderedAt,
    expectedAt: order.expectedAt,
    receivedAt: order.receivedAt,
    notes: order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    supplier: order.supplier,
  };
}

/**
 * Returns every purchase order for the current store, newest first.
 */
export async function getPurchaseOrders(): Promise<SupplierOrderSummary[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.supplierOrder.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    include: { supplier: { select: { id: true, name: true } } },
  });

  return rows.map(toSummary);
}

/**
 * Returns a single purchase order from the current store, or `null`.
 */
export async function getPurchaseOrder(
  id: string
): Promise<SupplierOrderSummary | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const row = await prisma.supplierOrder.findFirst({
    where: { id, storeId: store.id },
    include: { supplier: { select: { id: true, name: true } } },
  });

  return row ? toSummary(row) : null;
}

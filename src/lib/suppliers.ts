import "server-only";

import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Admin-only supplier reads. Suppliers are scoped to the current store and
 * mutations live in `src/lib/supplier-actions.ts`.
 */

export type AdminSupplier = {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  whatsappUrl: string | null;
  isActive: boolean;
  taxId: string | null;
  address: string | null;
  country: string | null;
  website: string | null;
  paymentTerms: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AdminSupplierListItem = AdminSupplier & {
  orderCount: number;
};

/**
 * Returns every supplier for the current store, active first and then by name,
 * with the number of purchase orders attached.
 */
export async function getAdminSuppliers(): Promise<AdminSupplierListItem[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.supplier.findMany({
    where: { storeId: store.id },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: { _count: { select: { orders: true } } },
  });

  return rows.map(({ _count, ...supplier }) => ({
    ...supplier,
    orderCount: _count.orders,
  }));
}

/**
 * Returns a single supplier from the current store, or `null`.
 */
export async function getAdminSupplier(
  id: string
): Promise<AdminSupplier | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  return prisma.supplier.findFirst({
    where: { id, storeId: store.id },
  });
}

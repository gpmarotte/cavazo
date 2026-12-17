import "server-only";

import type { Role } from "@/generated/prisma/enums";

import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Admin-only user reads. Mutations live in `src/lib/user-actions.ts`.
 */

export type AdminUserListItem = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  emailVerifiedAt: Date | null;
  phone: string | null;
  whatsappUrl: string | null;
  taxId: string | null;
  address: string | null;
  country: string | null;
  website: string | null;
  paymentTerms: string | null;
  notes: string | null;
  /** False for admin-created accounts that haven't chosen a password yet. */
  hasPassword: boolean;
  createdAt: Date;
  orderCount: number;
};

/**
 * Returns every account, newest first, with the number of orders attached so
 * the list can warn before deleting a customer that has purchase history.
 */
export async function getAdminUsers(): Promise<AdminUserListItem[]> {
  const store = await getCurrentStore();
  if (!store) {
    return [];
  }

  const rows = await prisma.user.findMany({
    where: { storeId: store.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      phone: true,
      whatsappUrl: true,
      taxId: true,
      address: true,
      country: true,
      website: true,
      paymentTerms: true,
      notes: true,
      passwordHash: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map(({ _count, passwordHash, ...user }) => ({
    ...user,
    hasPassword: passwordHash !== null,
    orderCount: _count.orders,
  }));
}

/**
 * Returns a single account, or `null` when missing.
 */
export async function getAdminUser(
  id: string
): Promise<AdminUserListItem | null> {
  const store = await getCurrentStore();
  if (!store) {
    return null;
  }

  const row = await prisma.user.findFirst({
    where: { id, storeId: store.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      phone: true,
      whatsappUrl: true,
      taxId: true,
      address: true,
      country: true,
      website: true,
      paymentTerms: true,
      notes: true,
      passwordHash: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });

  if (!row) {
    return null;
  }

  const { _count, passwordHash, ...user } = row;
  return {
    ...user,
    hasPassword: passwordHash !== null,
    orderCount: _count.orders,
  };
}

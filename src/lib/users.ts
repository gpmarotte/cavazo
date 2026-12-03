import "server-only";

import type { Role } from "@/generated/prisma/enums";

import { prisma } from "./prisma";

/**
 * Admin-only user reads. Mutations live in `src/lib/user-actions.ts`.
 */

export type AdminUserListItem = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  orderCount: number;
};

/**
 * Returns every account, newest first, with the number of orders attached so
 * the list can warn before deleting a customer that has purchase history.
 */
export async function getAdminUsers(): Promise<AdminUserListItem[]> {
  const rows = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map(({ _count, ...user }) => ({
    ...user,
    orderCount: _count.orders,
  }));
}

/**
 * Returns a single account, or `null` when missing.
 */
export async function getAdminUser(
  id: string
): Promise<AdminUserListItem | null> {
  const row = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });

  if (!row) {
    return null;
  }

  const { _count, ...user } = row;
  return { ...user, orderCount: _count.orders };
}

"use server";

import { revalidatePath } from "next/cache";

import type { Role } from "@/generated/prisma/enums";

import { getCurrentUser } from "./auth";
import { getPlanLimits } from "./billing/plans";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Admin user mutations. Every action re-verifies the ADMIN role against the
 * database (the Proxy is only an optimistic first line of defense).
 *
 * Guards that protect the back office from locking itself out:
 * - admins cannot change their own role,
 * - the last remaining admin cannot be demoted,
 * - accounts with order history cannot be deleted (it would cascade-delete
 *   purchase orders and erase sales history).
 */

export type UserActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type UserInput = {
  name: string;
  email: string;
  role: Role;
  /** Administrative attestation that the email address is valid. */
  emailVerified: boolean;
};

const MAX_NAME_LENGTH = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function updateUserRole(
  userId: string,
  role: Role
): Promise<UserActionResult> {
  const actor = await getCurrentUser();
  const store = await getCurrentStore();
  if (actor?.role !== "STORE_ADMIN" || !store || actor.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  if (role !== "STORE_ADMIN" && role !== "CUSTOMER") {
    return { ok: false, error: "invalidRole" };
  }

  const target = await prisma.user.findFirst({
    where: { id: userId, storeId: store.id },
    select: { id: true, role: true },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  if (target.id === actor.id) {
    return { ok: false, error: "cannotChangeOwnRole" };
  }

  if (target.role === role) {
    return { ok: true };
  }

  if (role === "STORE_ADMIN" && target.role !== "STORE_ADMIN") {
    const limits = getPlanLimits(store.plan);
    const seats = await prisma.user.count({
      where: { role: "STORE_ADMIN", storeId: store.id },
    });
    if (seats >= limits.maxSeats) {
      return { ok: false, error: "planLimitSeats" };
    }
  }

  if (target.role === "STORE_ADMIN" && role === "CUSTOMER") {
    const adminCount = await prisma.user.count({
      where: { role: "STORE_ADMIN", storeId: store.id },
    });
    if (adminCount <= 1) {
      return { ok: false, error: "lastAdmin" };
    }
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });

  revalidatePath("/admin/users");

  return { ok: true };
}

export async function deleteUser(userId: string): Promise<UserActionResult> {
  const actor = await getCurrentUser();
  const store = await getCurrentStore();
  if (actor?.role !== "STORE_ADMIN" || !store || actor.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  if (userId === actor.id) {
    return { ok: false, error: "cannotDeleteSelf" };
  }

  const target = await prisma.user.findFirst({
    where: { id: userId, storeId: store.id },
    select: { id: true, _count: { select: { orders: true } } },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  if (target._count.orders > 0) {
    return { ok: false, error: "userHasOrders" };
  }

  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/admin/users");

  return { ok: true };
}

export async function updateUser(
  id: string,
  input: UserInput
): Promise<UserActionResult> {
  const actor = await getCurrentUser();
  const store = await getCurrentStore();
  if (actor?.role !== "STORE_ADMIN" || !store || actor.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }
  if (!email) {
    return {
      ok: false,
      error: "emailRequired",
      fieldErrors: { email: "emailRequired" },
    };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return {
      ok: false,
      error: "invalidEmail",
      fieldErrors: { email: "invalidEmail" },
    };
  }
  if (input.role !== "STORE_ADMIN" && input.role !== "CUSTOMER") {
    return { ok: false, error: "invalidRole" };
  }

  const target = await prisma.user.findFirst({
    where: { id, storeId: store.id },
    select: {
      id: true,
      email: true,
      role: true,
      emailVerifiedAt: true,
    },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  if (target.id === actor.id && target.role !== input.role) {
    return { ok: false, error: "cannotChangeOwnRole" };
  }

  if (input.role === "STORE_ADMIN" && target.role !== "STORE_ADMIN") {
    const limits = getPlanLimits(store.plan);
    const seats = await prisma.user.count({
      where: { role: "STORE_ADMIN", storeId: store.id },
    });
    if (seats >= limits.maxSeats) {
      return { ok: false, error: "planLimitSeats" };
    }
  }

  if (target.role === "STORE_ADMIN" && input.role === "CUSTOMER") {
    const adminCount = await prisma.user.count({
      where: { role: "STORE_ADMIN", storeId: store.id },
    });
    if (adminCount <= 1) {
      return { ok: false, error: "lastAdmin" };
    }
  }

  if (email !== target.email) {
    const taken = await prisma.user.findFirst({
      where: { email, storeId: store.id },
      select: { id: true },
    });
    if (taken && taken.id !== id) {
      return {
        ok: false,
        error: "emailTaken",
        fieldErrors: { email: "emailTaken" },
      };
    }
  }

  const emailVerifiedAt = input.emailVerified
    ? (target.emailVerifiedAt ?? new Date())
    : null;

  await prisma.user.update({
    where: { id },
    data: {
      name: name.length > 0 ? name : null,
      email,
      role: input.role,
      emailVerifiedAt,
    },
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);

  return { ok: true };
}

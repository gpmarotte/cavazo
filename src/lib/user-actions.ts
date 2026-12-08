"use server";

import { revalidatePath } from "next/cache";

import type { Role } from "@/generated/prisma/enums";
import { routing } from "@/i18n/routing";

import { getCurrentUser } from "./auth";
import { getPlanLimits } from "./billing/plans";
import { sendVerificationEmail } from "./email";
import { prisma } from "./prisma";
import { getCurrentStore, getStoreBaseUrl } from "./store";
import { createVerificationToken } from "./verification";

/**
 * Admin user mutations. Every action re-verifies the ADMIN role against the
 * database (the Proxy is only an optimistic first line of defense).
 *
 * Guards that protect the back office from locking itself out:
 * - admins cannot change their own role,
 * - the last remaining admin cannot be demoted,
 * - accounts with order history cannot be deleted (it would cascade-delete
 *   purchase orders and erase sales history).
 *
 * Admins can only create customer accounts. New accounts are passwordless and
 * unverified; the invitee picks a password when they open the verification link.
 */

export type UserActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type CreateUserResult =
  | { ok: true; userId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type UserInput = {
  name: string;
  email: string;
  role: Role;
  /** Administrative attestation that the email address is valid. */
  emailVerified: boolean;
};

export type NewUserInput = {
  name: string;
  email: string;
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
    select: {
      id: true,
      email: true,
      _count: { select: { orders: true } },
    },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  if (target._count.orders > 0) {
    return { ok: false, error: "userHasOrders" };
  }

  // Drop any outstanding invite link so a deleted account cannot be recreated
  // by opening an old email.
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({
      where: {
        OR: [{ userId }, { email: target.email, storeId: store.id }],
      },
    }),
    prisma.user.delete({ where: { id: userId } }),
  ]);

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);

  return { ok: true };
}

/**
 * Creates a customer account without a password. The account stays unverified
 * until the invitee opens a verification link and chooses a password, so it
 * cannot sign in yet.
 */
export async function createUser(input: NewUserInput): Promise<CreateUserResult> {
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

  const taken = await prisma.user.findFirst({
    where: { email, storeId: store.id },
    select: { id: true },
  });
  if (taken) {
    return {
      ok: false,
      error: "emailTaken",
      fieldErrors: { email: "emailTaken" },
    };
  }

  // Admin-created accounts are always customers: back-office access is only
  // ever granted by promoting an existing account.
  const user = await prisma.user.create({
    data: {
      storeId: store.id,
      email,
      name: name.length > 0 ? name : null,
      role: "CUSTOMER",
      passwordHash: null,
      emailVerifiedAt: null,
    },
    select: { id: true },
  });

  revalidatePath("/admin/users");

  return { ok: true, userId: user.id };
}

/**
 * Emails a fresh verification link to a passwordless (admin-created) account.
 * Opening it lets the invitee choose a password and activates the account.
 */
export async function sendUserVerificationEmail(
  userId: string,
  requestedLocale: string
): Promise<UserActionResult> {
  const actor = await getCurrentUser();
  const store = await getCurrentStore();
  if (actor?.role !== "STORE_ADMIN" || !store || actor.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const target = await prisma.user.findFirst({
    where: { id: userId, storeId: store.id },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      emailVerifiedAt: true,
    },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }
  if (target.emailVerifiedAt) {
    return { ok: false, error: "userAlreadyVerified" };
  }
  if (target.passwordHash !== null) {
    // Only accounts that never chose a password need an invite; the others
    // already have credentials and are not awaiting activation.
    return { ok: false, error: "userHasPassword" };
  }

  const locale = routing.locales.includes(requestedLocale as "en")
    ? requestedLocale
    : routing.defaultLocale;

  const token = await createVerificationToken({
    email: target.email,
    name: target.name ?? target.email,
    storeId: store.id,
    userId: target.id,
  });
  const verificationUrl = `${await getStoreBaseUrl()}/${locale}/signup/verify?token=${encodeURIComponent(token)}`;

  const result = await sendVerificationEmail({
    to: target.email,
    name: target.name ?? target.email,
    url: verificationUrl,
    locale,
  });

  if (!result.ok) {
    // Let the admin retry immediately once delivery is fixed.
    await prisma.emailVerificationToken.deleteMany({
      where: { email: target.email, storeId: store.id },
    });
    return { ok: false, error: "emailSendFailed" };
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);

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
      passwordHash: true,
    },
  });

  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  if (input.emailVerified && target.passwordHash === null) {
    // A passwordless account cannot sign in, so verification would be a lie.
    // Send the invite email instead; it verifies the address when consumed.
    return { ok: false, error: "userHasNoPassword" };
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

    // A pending invite points at the old address, so it must not stay usable.
    await prisma.emailVerificationToken.deleteMany({
      where: { OR: [{ userId: id }, { email: target.email, storeId: store.id }] },
    });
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

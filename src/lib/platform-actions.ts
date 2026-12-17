"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";

import type { PlanTier } from "@/generated/prisma/enums";

import { getCurrentUser } from "./auth";
import { addDays, GRACE_DAYS, TRIAL_DAYS } from "./billing/plans";
import { prisma } from "./prisma";
import { clearStoreCache, DEFAULT_STORE_SLUG } from "./tenancy";

/**
 * Platform-operator mutations. Every action re-verifies the PLATFORM_ADMIN role
 * against the database (the Proxy is only an optimistic first line of defense).
 */

export type PlatformActionResult =
  | { ok: true; storeId?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type CreateStoreInput = {
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  plan: PlanTier;
};

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;
const MAX_NAME_LENGTH = 100;

const RESERVED_SLUGS = new Set([
  "www",
  "app",
  "api",
  "admin",
  "platform",
  "mail",
  "support",
  "static",
  "assets",
  "cdn",
  "auth",
  "login",
  "signup",
  "store",
  "stores",
]);

const PLANS: PlanTier[] = ["FREE", "PRO"];

async function isOperator(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "PLATFORM_ADMIN";
}

function revalidatePlatform(storeId?: string) {
  revalidatePath("/platform");
  revalidatePath("/platform/stores");
  if (storeId) {
    revalidatePath(`/platform/stores/${storeId}`);
  }
}

function normalizeSlug(value: string): string {
  return value.trim().toLowerCase();
}

export async function createStore(
  input: CreateStoreInput
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }

  const name = input.name.trim();
  const slug = normalizeSlug(input.slug);
  const ownerName = input.ownerName.trim();
  const ownerEmail = input.ownerEmail.trim().toLowerCase();
  const plan: PlanTier = PLANS.includes(input.plan) ? input.plan : "FREE";

  if (!name) {
    return {
      ok: false,
      error: "storeNameRequired",
      fieldErrors: { name: "storeNameRequired" },
    };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }
  if (!slug) {
    return {
      ok: false,
      error: "slugRequired",
      fieldErrors: { slug: "slugRequired" },
    };
  }
  if (
    slug.length < 2 ||
    slug.length > 63 ||
    !SLUG_PATTERN.test(slug) ||
    RESERVED_SLUGS.has(slug)
  ) {
    return {
      ok: false,
      error: "invalidSlug",
      fieldErrors: { slug: "invalidSlug" },
    };
  }
  if (!ownerName) {
    return {
      ok: false,
      error: "ownerNameRequired",
      fieldErrors: { ownerName: "ownerNameRequired" },
    };
  }
  if (ownerName.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { ownerName: "nameTooLong" },
    };
  }
  if (!ownerEmail) {
    return {
      ok: false,
      error: "emailRequired",
      fieldErrors: { ownerEmail: "emailRequired" },
    };
  }
  if (!EMAIL_PATTERN.test(ownerEmail) || ownerEmail.length > 254) {
    return {
      ok: false,
      error: "invalidEmail",
      fieldErrors: { ownerEmail: "invalidEmail" },
    };
  }
  if (!input.ownerPassword) {
    return {
      ok: false,
      error: "passwordRequired",
      fieldErrors: { ownerPassword: "passwordRequired" },
    };
  }
  if (input.ownerPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooShort",
      fieldErrors: { ownerPassword: "passwordTooShort" },
    };
  }
  if (input.ownerPassword.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooLong",
      fieldErrors: { ownerPassword: "passwordTooLong" },
    };
  }

  const existing = await prisma.store.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      error: "slugTaken",
      fieldErrors: { slug: "slugTaken" },
    };
  }

  const passwordHash = await hash(input.ownerPassword, 12);

  try {
    const store = await prisma.store.create({
      data: {
        name,
        slug,
        status: "TRIAL",
        trialEndsAt: addDays(new Date(), TRIAL_DAYS),
        plan,
        users: {
          create: {
            email: ownerEmail,
            name: ownerName,
            passwordHash,
            role: "STORE_ADMIN",
            emailVerifiedAt: new Date(),
          },
        },
        settings: { create: {} },
      },
      select: { id: true },
    });

    clearStoreCache();
    revalidatePlatform(store.id);
    return { ok: true, storeId: store.id };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return {
        ok: false,
        error: "slugTaken",
        fieldErrors: { slug: "slugTaken" },
      };
    }
    console.error("[platform] Failed to create store:", error);
    return { ok: false, error: "storeCreateFailed" };
  }
}

export async function renameStore(
  storeId: string,
  name: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }

  const trimmed = name.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "storeNameRequired",
      fieldErrors: { name: "storeNameRequired" },
    };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }

  await prisma.store.update({ where: { id: storeId }, data: { name: trimmed } });
  clearStoreCache();
  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function setStorePlan(
  storeId: string,
  plan: PlanTier
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }
  if (!PLANS.includes(plan)) {
    return { ok: false, error: "invalidPlan" };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }

  await prisma.store.update({ where: { id: storeId }, data: { plan } });
  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function setStoreStatus(
  storeId: string,
  status: "TRIAL" | "ACTIVE" | "PAST_DUE" | "SUSPENDED",
  reason = ""
): Promise<PlatformActionResult> {
  const user = await getCurrentUser();
  if (user?.role !== "PLATFORM_ADMIN") {
    return { ok: false, error: "unauthorized" };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, graceEndsAt: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }

  // Keep lifecycle timestamps consistent with the status the operator chose:
  // a manual trial starts a fresh trial window, a manual past-due starts the
  // grace clock, and returning to active clears any running grace.
  const now = new Date();
  const data: {
    status: typeof status;
    trialEndsAt?: Date;
    graceEndsAt?: Date | null;
    statusReason: string | null;
    statusChangedAt: Date;
    statusChangedBy: string;
  } = {
    status,
    statusReason:
      status === "ACTIVE" ? null : reason.trim().slice(0, 280) || null,
    statusChangedAt: now,
    statusChangedBy: user.email,
  };

  if (status === "TRIAL") {
    data.trialEndsAt = addDays(now, TRIAL_DAYS);
  }
  if (status === "ACTIVE") {
    data.graceEndsAt = null;
  }
  if (status === "PAST_DUE") {
    data.graceEndsAt =
      store.graceEndsAt && store.graceEndsAt.getTime() > now.getTime()
        ? store.graceEndsAt
        : addDays(now, GRACE_DAYS);
  }

  await prisma.store.update({ where: { id: storeId }, data });
  clearStoreCache();
  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function createStoreOwner(
  storeId: string,
  name: string,
  email: string,
  password: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }

  const trimmedName = name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (trimmedName.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return {
      ok: false,
      error: "emailRequired",
      fieldErrors: { email: "emailRequired" },
    };
  }
  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
    return {
      ok: false,
      error: "invalidEmail",
      fieldErrors: { email: "invalidEmail" },
    };
  }

  if (!password) {
    return {
      ok: false,
      error: "passwordRequired",
      fieldErrors: { password: "passwordRequired" },
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooShort",
      fieldErrors: { password: "passwordTooShort" },
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooLong",
      fieldErrors: { password: "passwordTooLong" },
    };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }

  const existing = await prisma.user.findFirst({
    where: { storeId, role: "STORE_ADMIN" },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "ownerExists" };
  }

  const taken = await prisma.user.findFirst({
    where: { storeId, email: normalizedEmail },
    select: { id: true },
  });
  if (taken) {
    return {
      ok: false,
      error: "emailTaken",
      fieldErrors: { email: "emailTaken" },
    };
  }

  const passwordHash = await hash(password, 12);

  try {
    await prisma.user.create({
      data: {
        storeId,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
        role: "STORE_ADMIN",
        emailVerifiedAt: new Date(),
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return {
        ok: false,
        error: "emailTaken",
        fieldErrors: { email: "emailTaken" },
      };
    }
    console.error("[platform] Failed to create store owner:", error);
    return { ok: false, error: "unknown" };
  }

  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function updateStoreOwner(
  storeId: string,
  name: string,
  email: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }

  const trimmedName = name.trim();
  if (!trimmedName) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (trimmedName.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return {
      ok: false,
      error: "emailRequired",
      fieldErrors: { email: "emailRequired" },
    };
  }
  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
    return {
      ok: false,
      error: "invalidEmail",
      fieldErrors: { email: "invalidEmail" },
    };
  }

  const owner = await prisma.user.findFirst({
    where: { storeId, role: "STORE_ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!owner) {
    return { ok: false, error: "ownerNotFound" };
  }

  // Emails are unique per store; reject a clash before the database does.
  const taken = await prisma.user.findFirst({
    where: {
      storeId,
      email: normalizedEmail,
      NOT: { id: owner.id },
    },
    select: { id: true },
  });
  if (taken) {
    return {
      ok: false,
      error: "emailTaken",
      fieldErrors: { email: "emailTaken" },
    };
  }

  try {
    await prisma.user.update({
      where: { id: owner.id },
      data: { name: trimmedName, email: normalizedEmail },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return {
        ok: false,
        error: "emailTaken",
        fieldErrors: { email: "emailTaken" },
      };
    }
    console.error("[platform] Failed to update owner:", error);
    return { ok: false, error: "unknown" };
  }

  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function resetOwnerPassword(
  storeId: string,
  password: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }
  if (!password) {
    return {
      ok: false,
      error: "passwordRequired",
      fieldErrors: { password: "passwordRequired" },
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooShort",
      fieldErrors: { password: "passwordTooShort" },
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooLong",
      fieldErrors: { password: "passwordTooLong" },
    };
  }

  const owner = await prisma.user.findFirst({
    where: { storeId, role: "STORE_ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!owner) {
    return { ok: false, error: "ownerNotFound" };
  }

  const passwordHash = await hash(password, 12);
  await prisma.user.update({
    where: { id: owner.id },
    data: { passwordHash },
  });

  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function resetStoreUserPassword(
  storeId: string,
  userId: string,
  password: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }
  if (!password) {
    return {
      ok: false,
      error: "passwordRequired",
      fieldErrors: { password: "passwordRequired" },
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooShort",
      fieldErrors: { password: "passwordTooShort" },
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: "passwordTooLong",
      fieldErrors: { password: "passwordTooLong" },
    };
  }

  const target = await prisma.user.findFirst({
    where: { id: userId, storeId },
    select: { id: true },
  });
  if (!target) {
    return { ok: false, error: "userNotFound" };
  }

  const passwordHash = await hash(password, 12);
  await prisma.user.update({
    where: { id: target.id },
    data: { passwordHash },
  });

  revalidatePlatform(storeId);
  return { ok: true, storeId };
}

export async function deleteStore(
  storeId: string,
  confirmation: string
): Promise<PlatformActionResult> {
  if (!(await isOperator())) {
    return { ok: false, error: "unauthorized" };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }
  if (store.slug === DEFAULT_STORE_SLUG) {
    return { ok: false, error: "cannotDeleteDefaultStore" };
  }
  if (confirmation.trim().toLowerCase() !== store.slug) {
    return { ok: false, error: "confirmationMismatch" };
  }

  try {
    // Delete tenant rows explicitly, in dependency order, instead of relying on
    // cascade ordering: `Product.categoryId` is `Restrict`, so a store with
    // products could otherwise fail while Postgres removes categories first.
    await prisma.$transaction([
      prisma.purchaseOrder.deleteMany({ where: { storeId } }),
      prisma.product.deleteMany({ where: { storeId } }),
      prisma.categoryAttribute.deleteMany({ where: { storeId } }),
      prisma.category.deleteMany({ where: { storeId } }),
      prisma.emailVerificationToken.deleteMany({ where: { storeId } }),
      prisma.user.deleteMany({ where: { storeId } }),
      prisma.store.delete({ where: { id: storeId } }),
    ]);
  } catch (error) {
    console.error("[platform] Failed to delete store:", error);
    return { ok: false, error: "storeDeleteFailed" };
  }

  clearStoreCache();
  revalidatePlatform();
  return { ok: true };
}

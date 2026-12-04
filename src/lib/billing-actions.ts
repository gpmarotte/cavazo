"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { PlanTier } from "@/generated/prisma/enums";

import { getCurrentUser, type AuthUser } from "./auth";
import { getBillingProvider } from "./billing";
import { getStoreSubscription } from "./billing/subscriptions";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Store-owner and platform billing actions. Both entry points share these
 * actions: a store admin can only act on their own store, while a platform
 * operator passes a `storeId` and can act on any store.
 */

type TargetStore = { storeId: string; returnPath: string };

function readLocale(formData: FormData): "en" | "es" {
  return formData.get("locale") === "es" ? "es" : "en";
}

function fallbackPath(user: AuthUser | null): string {
  return user?.role === "PLATFORM_ADMIN" ? "/platform/stores" : "/admin/billing";
}

async function requestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const proto =
    requestHeaders.get("x-forwarded-proto") ??
    (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

async function resolveTarget(
  user: AuthUser,
  formData: FormData
): Promise<TargetStore | null> {
  if (user.role === "PLATFORM_ADMIN") {
    const storeId = String(formData.get("storeId") ?? "").trim();
    if (!storeId) {
      return null;
    }
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true },
    });
    return store
      ? { storeId: store.id, returnPath: `/platform/stores/${store.id}/billing` }
      : null;
  }

  const store = await getCurrentStore();
  if (user.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return null;
  }
  return { storeId: store.id, returnPath: "/admin/billing" };
}

async function ensureCustomer(
  storeId: string
): Promise<{ ok: true; customerId: string } | { ok: false; error: string }> {
  const provider = getBillingProvider();
  if (!provider.isConfigured()) {
    return { ok: false, error: "billingNotConfigured" };
  }

  const existing = await getStoreSubscription(storeId);
  if (existing?.providerCustomerId) {
    return { ok: true, customerId: existing.providerCustomerId };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { name: true },
  });
  if (!store) {
    return { ok: false, error: "storeNotFound" };
  }

  try {
    const { customerId } = await provider.createCustomer({
      storeId,
      name: store.name,
    });
    await prisma.subscription.upsert({
      where: { storeId },
      update: { provider: provider.name, providerCustomerId: customerId },
      create: {
        storeId,
        provider: provider.name,
        providerCustomerId: customerId,
        status: "INCOMPLETE",
        planTier: "FREE",
      },
    });
    return { ok: true, customerId };
  } catch (error) {
    console.error("[billing] Failed to create customer:", error);
    return { ok: false, error: "billingFailed" };
  }
}

export async function startCheckout(formData: FormData): Promise<void> {
  const locale = readLocale(formData);
  const user = await getCurrentUser();
  const fail = (error: string): never =>
    redirect(`/${locale}${fallbackPath(user)}?error=${error}`);

  if (!user) {
    return fail("signInRequired");
  }

  const target = await resolveTarget(user, formData);
  if (!target) {
    return fail("unauthorized");
  }

  const customer = await ensureCustomer(target.storeId);
  if (!customer.ok) {
    return fail(customer.error);
  }

  const plan: PlanTier = formData.get("plan") === "FREE" ? "FREE" : "PRO";
  const origin = await requestOrigin();
  const returnUrl = `${origin}/${locale}${target.returnPath}`;
  const provider = getBillingProvider();

  let url: string | null = null;
  try {
    ({ url } = await provider.createCheckoutSession({
      storeId: target.storeId,
      planTier: plan,
      providerCustomerId: customer.customerId,
      successUrl: `${returnUrl}?checkout=success`,
      cancelUrl: `${returnUrl}?checkout=cancelled`,
    }));
  } catch (error) {
    console.error("[billing] Failed to create checkout session:", error);
  }

  if (!url) {
    return fail("billingFailed");
  }
  redirect(url);
}

export async function openPortal(formData: FormData): Promise<void> {
  const locale = readLocale(formData);
  const user = await getCurrentUser();
  const fail = (error: string): never =>
    redirect(`/${locale}${fallbackPath(user)}?error=${error}`);

  if (!user) {
    return fail("signInRequired");
  }

  const target = await resolveTarget(user, formData);
  if (!target) {
    return fail("unauthorized");
  }

  const subscription = await getStoreSubscription(target.storeId);
  if (!subscription?.providerCustomerId) {
    return fail("noBillingCustomer");
  }

  const provider = getBillingProvider();
  if (!provider.isConfigured()) {
    return fail("billingNotConfigured");
  }

  const origin = await requestOrigin();
  let url: string | null = null;
  try {
    ({ url } = await provider.createPortalSession({
      providerCustomerId: subscription.providerCustomerId,
      returnUrl: `${origin}/${locale}${target.returnPath}`,
    }));
  } catch (error) {
    console.error("[billing] Failed to create portal session:", error);
  }

  if (!url) {
    return fail("billingFailed");
  }
  redirect(url);
}

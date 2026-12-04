import "server-only";

import type { StoreStatus, SubscriptionStatus } from "@/generated/prisma/enums";

import { prisma } from "../prisma";
import { clearStoreCache } from "../tenancy";
import { addDays, GRACE_DAYS } from "./plans";
import type { BillingEvent } from "./types";

/**
 * Subscription persistence + store-status sync. Shared by the webhook handler
 * and the development mock checkout route.
 */

export function storeStatusForSubscription(
  status: SubscriptionStatus
): StoreStatus {
  switch (status) {
    case "ACTIVE":
    case "TRIALING":
      return "ACTIVE";
    default:
      return "PAST_DUE";
  }
}

export async function getStoreSubscription(storeId: string) {
  return prisma.subscription.findUnique({ where: { storeId } });
}

function providerName(): string {
  const configured = (process.env.BILLING_PROVIDER ?? "").trim().toLowerCase();
  if (configured === "stripe" || configured === "mock") {
    return configured;
  }
  return process.env.STRIPE_SECRET_KEY ? "stripe" : "mock";
}

/**
 * Applies a normalized billing event: upserts the subscription (if the store is
 * known) and mirrors the resulting status/plan onto the `Store`.
 */
export async function syncSubscription(event: BillingEvent): Promise<void> {
  let storeId = event.storeId;

  if (!storeId && event.providerSubId) {
    const existing = await prisma.subscription.findUnique({
      where: { providerSubId: event.providerSubId },
      select: { storeId: true },
    });
    storeId = existing?.storeId ?? null;
  }

  if (!storeId && event.providerCustomerId) {
    const existing = await prisma.subscription.findFirst({
      where: { providerCustomerId: event.providerCustomerId },
      select: { storeId: true },
    });
    storeId = existing?.storeId ?? null;
  }

  if (!storeId) {
    return;
  }

  const status = event.status ?? "ACTIVE";
  const planTier = event.planTier ?? "FREE";

  await prisma.subscription.upsert({
    where: { storeId },
    update: {
      provider: providerName(),
      ...(event.providerCustomerId
        ? { providerCustomerId: event.providerCustomerId }
        : {}),
      ...(event.providerSubId ? { providerSubId: event.providerSubId } : {}),
      status,
      planTier,
      currentPeriodEnd: event.currentPeriodEnd,
      cancelAtPeriodEnd: event.cancelAtPeriodEnd ?? false,
    },
    create: {
      storeId,
      provider: providerName(),
      providerCustomerId: event.providerCustomerId,
      providerSubId: event.providerSubId,
      status,
      planTier,
      currentPeriodEnd: event.currentPeriodEnd,
      cancelAtPeriodEnd: event.cancelAtPeriodEnd ?? false,
    },
  });

  const nextStatus = storeStatusForSubscription(status);

  // Keep a running grace window instead of extending it on every retry event;
  // entering PAST_DUE starts the clock, returning to a paid state clears it.
  const existing = await prisma.store.findUnique({
    where: { id: storeId },
    select: { graceEndsAt: true },
  });
  const graceEndsAt =
    nextStatus === "PAST_DUE"
      ? (existing?.graceEndsAt ?? addDays(new Date(), GRACE_DAYS))
      : null;

  await prisma.store.update({
    where: { id: storeId },
    data: {
      status: nextStatus,
      plan: planTier,
      graceEndsAt,
    },
  });

  clearStoreCache();
}

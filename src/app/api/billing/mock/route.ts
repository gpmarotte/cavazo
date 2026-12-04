import { NextResponse } from "next/server";

import { getBillingProvider } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { clearStoreCache } from "@/lib/tenancy";

/**
 * Development-only activation endpoint used by the mock billing provider. It
 * simulates a completed checkout so the store-owner billing flow can be
 * exercised without Stripe keys. Never available in production.
 */
export async function GET(request: Request) {
  const allowMock =
    getBillingProvider().name === "mock" &&
    (process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_MOCK_BILLING === "1");

  if (!allowMock) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const storeId = url.searchParams.get("storeId");
  const plan = url.searchParams.get("plan") === "PRO" ? "PRO" : "FREE";
  const returnUrl = url.searchParams.get("return") ?? url.searchParams.get("cancel");

  if (!storeId) {
    return NextResponse.redirect(new URL("/", url), 303);
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true },
  });
  if (!store) {
    return NextResponse.redirect(new URL("/", url), 303);
  }

  const currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.subscription.upsert({
    where: { storeId },
    update: {
      provider: "mock",
      providerCustomerId: `mock_cus_${storeId}`,
      providerSubId: `mock_sub_${storeId}`,
      status: "ACTIVE",
      planTier: plan,
      currentPeriodEnd,
      cancelAtPeriodEnd: false,
    },
    create: {
      storeId,
      provider: "mock",
      providerCustomerId: `mock_cus_${storeId}`,
      providerSubId: `mock_sub_${storeId}`,
      status: "ACTIVE",
      planTier: plan,
      currentPeriodEnd,
      cancelAtPeriodEnd: false,
    },
  });

  await prisma.store.update({
    where: { id: storeId },
    data: { status: "ACTIVE", plan, graceEndsAt: null },
  });

  clearStoreCache();

  const target = returnUrl ? new URL(returnUrl, url) : new URL("/", url);
  return NextResponse.redirect(target, 303);
}

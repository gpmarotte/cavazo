import { NextResponse } from "next/server";

import { getBillingProvider } from "@/lib/billing";
import { syncSubscription } from "@/lib/billing/subscriptions";

/**
 * Billing provider webhook. Excluded from the locale proxy (the matcher skips
 * `/api`), so it receives the raw provider payload and verifies its signature.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("stripe-signature") ??
    request.headers.get("x-billing-signature");

  const provider = getBillingProvider();

  let event;
  try {
    event = await provider.parseWebhookEvent({ rawBody, signature });
  } catch (error) {
    console.error("[billing] Webhook rejected:", error);
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  if (!event) {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    await syncSubscription(event);
  } catch (error) {
    console.error("[billing] Failed to sync subscription:", error);
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

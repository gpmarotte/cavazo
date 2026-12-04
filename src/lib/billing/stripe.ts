import { createHmac, timingSafeEqual } from "node:crypto";

import type { PlanTier, SubscriptionStatus } from "@/generated/prisma/enums";

import type {
  BillingCustomerInput,
  BillingEvent,
  BillingProvider,
  CheckoutSessionInput,
  PortalSessionInput,
  WebhookInput,
} from "./types";

/**
 * Stripe adapter using the HTTPS API directly (no SDK dependency). Checkout
 * Sessions + Billing Portal Sessions cover the subscription lifecycle; the
 * webhook handler normalizes Stripe events into `BillingEvent`.
 */

const STRIPE_API = "https://api.stripe.com/v1";

type StripeSubscription = {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end?: boolean;
  current_period_end?: number;
  metadata?: Record<string, string>;
  items?: {
    data?: Array<{
      current_period_end?: number;
      price?: { id?: string };
    }>;
  };
};

type StripeCheckoutSession = {
  id: string;
  url: string;
  client_reference_id?: string | null;
  customer?: string | null;
  subscription?: string | null;
};

function secretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return key;
}

async function stripePost<T>(
  path: string,
  params: Record<string, string | undefined>
): Promise<T> {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      body.append(key, value);
    }
  }

  const response = await fetch(`${STRIPE_API}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error(
      `Stripe ${path} failed (${response.status}): ${await response.text()}`
    );
  }
  return (await response.json()) as T;
}

async function stripeGet<T>(path: string): Promise<T> {
  const response = await fetch(`${STRIPE_API}/${path}`, {
    headers: { Authorization: `Bearer ${secretKey()}` },
  });
  if (!response.ok) {
    throw new Error(
      `Stripe ${path} failed (${response.status}): ${await response.text()}`
    );
  }
  return (await response.json()) as T;
}

function mapStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "trialing":
      return "TRIALING";
    case "past_due":
      return "PAST_DUE";
    case "canceled":
      return "CANCELED";
    case "unpaid":
    case "paused":
      return "PAST_DUE";
    case "incomplete":
    case "incomplete_expired":
    default:
      return "INCOMPLETE";
  }
}

function planForPrice(priceId: string | undefined): PlanTier | null {
  if (!priceId) {
    return null;
  }
  const proPrice = process.env.STRIPE_PRICE_PRO;
  if (proPrice) {
    return priceId === proPrice ? "PRO" : "FREE";
  }
  return "PRO";
}

function eventTypeForStatus(status: SubscriptionStatus): BillingEvent["type"] {
  if (status === "ACTIVE" || status === "TRIALING") {
    return "subscription.activated";
  }
  if (status === "CANCELED") {
    return "subscription.canceled";
  }
  if (status === "PAST_DUE" || status === "INCOMPLETE") {
    return "subscription.past_due";
  }
  return "subscription.updated";
}

function toEvent(subscription: StripeSubscription): BillingEvent {
  const status = mapStatus(subscription.status);
  const priceId = subscription.items?.data?.[0]?.price?.id;
  const periodEnd =
    subscription.current_period_end ??
    subscription.items?.data?.[0]?.current_period_end;

  return {
    type: eventTypeForStatus(status),
    storeId: subscription.metadata?.storeId ?? null,
    providerCustomerId: subscription.customer ?? null,
    providerSubId: subscription.id,
    status,
    planTier: planForPrice(priceId),
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
  };
}

function verifySignature(rawBody: string, signature: string | null): void {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not set");
  }
  if (!signature) {
    throw new Error("Missing Stripe-Signature header");
  }

  const parts: Record<string, string> = {};
  for (const part of signature.split(",")) {
    const index = part.indexOf("=");
    if (index > 0) {
      parts[part.slice(0, index)] = part.slice(index + 1);
    }
  }

  const timestamp = parts["t"];
  const provided = parts["v1"];
  if (!timestamp || !provided) {
    throw new Error("Malformed Stripe signature");
  }

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) {
    throw new Error("Stripe signature timestamp is outside the tolerance");
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    throw new Error("Invalid Stripe signature");
  }
}

export const stripeBillingProvider: BillingProvider = {
  name: "stripe",

  isConfigured: () => Boolean(process.env.STRIPE_SECRET_KEY),

  async createCustomer(input: BillingCustomerInput) {
    const customer = await stripePost<{ id: string }>("customers", {
      name: input.name,
      email: input.email ?? undefined,
      "metadata[storeId]": input.storeId,
    });
    return { customerId: customer.id };
  },

  async createCheckoutSession(input: CheckoutSessionInput) {
    const priceId = process.env.STRIPE_PRICE_PRO;
    if (!priceId) {
      throw new Error("STRIPE_PRICE_PRO is not set");
    }

    const session = await stripePost<StripeCheckoutSession>(
      "checkout/sessions",
      {
        mode: "subscription",
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        "line_items[0][price]": priceId,
        "line_items[0][quantity]": "1",
        client_reference_id: input.storeId,
        "metadata[storeId]": input.storeId,
        "subscription_data[metadata][storeId]": input.storeId,
        allow_promotion_codes: "true",
        customer: input.providerCustomerId ?? undefined,
        customer_email: input.providerCustomerId
          ? undefined
          : input.customerEmail ?? undefined,
      }
    );

    return { url: session.url };
  },

  async createPortalSession(input: PortalSessionInput) {
    const session = await stripePost<{ url: string }>(
      "billing_portal/sessions",
      {
        customer: input.providerCustomerId,
        return_url: input.returnUrl,
      }
    );
    return { url: session.url };
  },

  async parseWebhookEvent({ rawBody, signature }: WebhookInput) {
    verifySignature(rawBody, signature);

    const payload = JSON.parse(rawBody) as {
      type: string;
      data: { object: Record<string, unknown> };
    };
    const object = payload.data.object;

    if (payload.type === "checkout.session.completed") {
      const session = object as unknown as StripeCheckoutSession;
      if (!session.subscription) {
        return null;
      }
      const subscription = await stripeGet<StripeSubscription>(
        `subscriptions/${session.subscription}`
      );
      const event = toEvent(subscription);
      return {
        ...event,
        storeId: event.storeId ?? session.client_reference_id ?? null,
      };
    }

    if (
      payload.type === "customer.subscription.created" ||
      payload.type === "customer.subscription.updated" ||
      payload.type === "customer.subscription.deleted"
    ) {
      return toEvent(object as unknown as StripeSubscription);
    }

    if (
      payload.type === "invoice.paid" ||
      payload.type === "invoice.payment_failed"
    ) {
      const invoice = object as unknown as { subscription?: string | null };
      if (!invoice.subscription) {
        return null;
      }
      const subscription = await stripeGet<StripeSubscription>(
        `subscriptions/${invoice.subscription}`
      );
      return toEvent(subscription);
    }

    return null;
  },
};

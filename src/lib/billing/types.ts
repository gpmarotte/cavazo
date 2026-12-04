import type { PlanTier, SubscriptionStatus } from "@/generated/prisma/enums";

export type BillingEventType =
  | "subscription.activated"
  | "subscription.updated"
  | "subscription.past_due"
  | "subscription.canceled"
  | "checkout.completed";

/**
 * Provider-neutral, normalized webhook/event payload. The Stripe adapter (and
 * any future provider) translates its own event shape into this.
 */
export type BillingEvent = {
  type: BillingEventType;
  storeId: string | null;
  providerCustomerId: string | null;
  providerSubId: string | null;
  status: SubscriptionStatus | null;
  planTier: PlanTier | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean | null;
};

export type BillingCustomerInput = {
  storeId: string;
  name: string;
  email?: string | null;
};

export type CheckoutSessionInput = {
  storeId: string;
  planTier: PlanTier;
  providerCustomerId?: string | null;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
};

export type PortalSessionInput = {
  providerCustomerId: string;
  returnUrl: string;
};

export type WebhookInput = {
  rawBody: string;
  signature: string | null;
};

export interface BillingProvider {
  readonly name: string;
  isConfigured(): boolean;
  createCustomer(input: BillingCustomerInput): Promise<{ customerId: string }>;
  createCheckoutSession(input: CheckoutSessionInput): Promise<{ url: string }>;
  createPortalSession(input: PortalSessionInput): Promise<{ url: string }>;
  parseWebhookEvent(input: WebhookInput): Promise<BillingEvent | null>;
}

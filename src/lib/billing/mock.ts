import type { BillingProvider } from "./types";

/**
 * Development-only billing adapter. Checkout is simulated by an internal route
 * (`/api/billing/mock`) that activates the subscription, so the full
 * checkout → activation → UI flow works without Stripe keys.
 */
export const mockBillingProvider: BillingProvider = {
  name: "mock",

  isConfigured: () => true,

  async createCustomer({ storeId }) {
    return { customerId: `mock_cus_${storeId}` };
  },

  async createCheckoutSession(input) {
    const origin = new URL(input.successUrl).origin;
    const url = new URL("/api/billing/mock", origin);
    url.searchParams.set("storeId", input.storeId);
    url.searchParams.set("plan", input.planTier);
    url.searchParams.set("return", input.successUrl);
    url.searchParams.set("cancel", input.cancelUrl);
    return { url: url.toString() };
  },

  async createPortalSession(input) {
    return { url: input.returnUrl };
  },

  async parseWebhookEvent() {
    return null;
  },
};

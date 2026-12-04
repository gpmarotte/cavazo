import { mockBillingProvider } from "./mock";
import { stripeBillingProvider } from "./stripe";
import type { BillingProvider } from "./types";

export * from "./types";
export { PLAN_LIMITS, getPlanLimits, type PlanLimits } from "./plans";

/**
 * Selects the billing provider. `BILLING_PROVIDER=stripe|mock` wins; when it is
 * unset, Stripe is used if `STRIPE_SECRET_KEY` exists, otherwise development
 * falls back to the mock provider so the app runs without keys.
 */
export function getBillingProvider(): BillingProvider {
  const configured = (process.env.BILLING_PROVIDER ?? "").trim().toLowerCase();

  if (configured === "mock") {
    return mockBillingProvider;
  }

  if (configured === "stripe" || configured === "") {
    if (process.env.STRIPE_SECRET_KEY) {
      return stripeBillingProvider;
    }
    if (process.env.NODE_ENV !== "production") {
      return mockBillingProvider;
    }
    return stripeBillingProvider;
  }

  return stripeBillingProvider;
}

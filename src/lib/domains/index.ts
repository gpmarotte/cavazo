import "server-only";

import { getPlanLimits } from "../billing/plans";
import { mockDomainProvider } from "./mock";
import type { DomainProvider } from "./types";
import { vercelDomainProvider } from "./vercel";

export * from "./types";
export { normalizeDomain, isLocalHostname } from "./normalize";

/**
 * Selects the domain-provisioning provider. `DOMAIN_PROVIDER=vercel|mock` wins;
 * when unset, Vercel is used if its credentials exist, otherwise development
 * falls back to the mock provider (production still selects Vercel so the UI
 * reports "not configured").
 */
export function getDomainProvider(): DomainProvider {
  const configured = (process.env.DOMAIN_PROVIDER ?? "").trim().toLowerCase();

  if (configured === "mock") {
    return mockDomainProvider;
  }

  if (configured === "vercel") {
    return vercelDomainProvider;
  }

  if (vercelDomainProvider.isConfigured()) {
    return vercelDomainProvider;
  }

  return process.env.NODE_ENV !== "production"
    ? mockDomainProvider
    : vercelDomainProvider;
}

/** Plan gate for connecting a custom domain (PRO and above). */
export function planAllowsCustomDomain(plan: Parameters<typeof getPlanLimits>[0]) {
  return getPlanLimits(plan).customDomain;
}

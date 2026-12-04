"use server";

import { revalidatePath } from "next/cache";

import type { DomainStatus } from "@/generated/prisma/enums";
import type { Store } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";

import { getCurrentUser } from "./auth";
import { getPlanLimits } from "./billing/plans";
import { getDomainProvider, normalizeDomain } from "./domains";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";
import { ROOT_DOMAIN, clearStoreCache, isPlatformHostName } from "./tenancy";

/**
 * Store-owner custom-domain actions. Guarded like other store-admin actions:
 * the caller must be a STORE_ADMIN of the store resolved for the request, and
 * the plan must include custom domains (PRO).
 */

export type DomainActionResult =
  | { ok: true; status: DomainStatus }
  | { ok: false; error: string };

async function requireDomainAdmin(): Promise<
  { ok: true; store: Store } | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }
  return { ok: true, store };
}

function revalidateDomainSurfaces() {
  clearStoreCache();
  revalidatePath("/admin/domains");
  revalidatePath("/");
  revalidatePath("/catalog");
}

function mapProviderError(error: string | null | undefined): string {
  switch (error) {
    case "domain_already_in_use":
    case "domain_already_exists":
    case "forbidden":
      return "domainTaken";
    default:
      return "domainFailed";
  }
}

/** Connects a custom domain and records the provider's DNS challenges. */
export async function connectCustomDomain(input: {
  domain: string;
}): Promise<DomainActionResult> {
  const access = await requireDomainAdmin();
  if (!access.ok) {
    return { ok: false, error: access.error };
  }
  const { store } = access;

  if (!getPlanLimits(store.plan).customDomain) {
    return { ok: false, error: "customDomainRequiresPro" };
  }

  const domain = normalizeDomain(input.domain);
  if (!domain) {
    return { ok: false, error: "invalidDomain" };
  }

  // The platform's own hosts belong to subdomains, not custom domains.
  if (
    domain === ROOT_DOMAIN ||
    domain.endsWith(`.${ROOT_DOMAIN}`) ||
    isPlatformHostName(domain)
  ) {
    return { ok: false, error: "invalidDomain" };
  }

  const taken = await prisma.store.findFirst({
    where: { domain, NOT: { id: store.id } },
    select: { id: true },
  });
  if (taken) {
    return { ok: false, error: "domainTaken" };
  }

  const provider = getDomainProvider();
  if (!provider.isConfigured()) {
    return { ok: false, error: "domainNotConfigured" };
  }

  // Replacing a domain: detach the old mapping first (best effort) so Vercel
  // does not keep serving a host we no longer track.
  if (store.domain && store.domain !== domain) {
    try {
      await provider.removeDomain(store.domain);
    } catch (error) {
      console.error("[domains] Failed to remove previous domain:", error);
    }
  }

  let result;
  try {
    result = await provider.addDomain(domain);
  } catch (error) {
    console.error("[domains] Failed to add domain:", error);
    return { ok: false, error: "domainFailed" };
  }

  if (result.error) {
    return { ok: false, error: mapProviderError(result.error) };
  }

  const status: DomainStatus = result.verified ? "VERIFIED" : "PENDING";

  try {
    await prisma.store.update({
      where: { id: store.id },
      data: {
        domain,
        domainStatus: status,
        domainAddedAt: new Date(),
        domainVerification:
          result.verification.length > 0
            ? (result.verification as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return { ok: false, error: "domainTaken" };
    }
    console.error("[domains] Failed to persist domain:", error);
    return { ok: false, error: "domainFailed" };
  }

  revalidateDomainSurfaces();
  return { ok: true, status };
}

/** Re-checks DNS/SSL with the provider and updates the store's status. */
export async function verifyCustomDomain(): Promise<DomainActionResult> {
  const access = await requireDomainAdmin();
  if (!access.ok) {
    return { ok: false, error: access.error };
  }
  const { store } = access;

  if (!store.domain) {
    return { ok: false, error: "noDomain" };
  }

  const provider = getDomainProvider();
  if (!provider.isConfigured()) {
    return { ok: false, error: "domainNotConfigured" };
  }

  let result;
  try {
    result = await provider.verifyDomain(store.domain);
  } catch (error) {
    console.error("[domains] Failed to verify domain:", error);
    return { ok: false, error: "domainFailed" };
  }

  if (result.error) {
    return { ok: false, error: mapProviderError(result.error) };
  }

  const status: DomainStatus = result.verified ? "VERIFIED" : "PENDING";

  await prisma.store.update({
    where: { id: store.id },
    data: {
      domainStatus: status,
      domainVerification:
        result.verification.length > 0
          ? (result.verification as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
    },
  });

  revalidateDomainSurfaces();
  return { ok: true, status };
}

/** Detaches the provider mapping and clears the store's domain. */
export async function disconnectCustomDomain(): Promise<DomainActionResult> {
  const access = await requireDomainAdmin();
  if (!access.ok) {
    return { ok: false, error: access.error };
  }
  const { store } = access;

  if (!store.domain) {
    return { ok: false, error: "noDomain" };
  }

  const provider = getDomainProvider();
  if (provider.isConfigured()) {
    try {
      await provider.removeDomain(store.domain);
    } catch (error) {
      // Best effort: the local mapping is removed even if the provider call
      // fails, so the host stops resolving to this store immediately.
      console.error("[domains] Failed to remove provider domain:", error);
    }
  }

  await prisma.store.update({
    where: { id: store.id },
    data: {
      domain: null,
      domainStatus: "NONE",
      domainVerification: Prisma.JsonNull,
      domainAddedAt: null,
    },
  });

  revalidateDomainSurfaces();
  return { ok: true, status: "NONE" };
}

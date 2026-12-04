import "server-only";

import { cache } from "react";

import type { Store } from "@/generated/prisma/client";

import { prisma } from "./prisma";

/**
 * Store/tenant resolution.
 *
 * M10 keeps the app single-tenant: every request resolves to one default store
 * so existing behavior is unchanged. A later milestone replaces the body of
 * `getCurrentStore` with Host-based resolution (subdomain / custom domain) set
 * up by `src/proxy.ts`. Keeping this as the single seam means the data layer
 * never needs to know how a tenant is chosen.
 */

/** Slug of the store served until per-domain resolution lands (M11). */
export const DEFAULT_STORE_SLUG =
  process.env.DEFAULT_STORE_SLUG?.trim() || "cavazo";

/**
 * Resolves the store for the current request. Memoized per request so the many
 * data-access calls in a single render share one lookup.
 */
export const getCurrentStore = cache(async (): Promise<Store | null> => {
  return prisma.store.findUnique({ where: { slug: DEFAULT_STORE_SLUG } });
});

/**
 * Like `getCurrentStore`, but throws when no store is configured. Intended for
 * server actions and guards that cannot proceed without a tenant.
 */
export async function requireStore(): Promise<Store> {
  const store = await getCurrentStore();
  if (!store) {
    throw new Error(
      `No store configured for slug "${DEFAULT_STORE_SLUG}". Run \`npm run db:seed\`.`
    );
  }
  return store;
}

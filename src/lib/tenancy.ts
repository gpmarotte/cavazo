import type { Store } from "@/generated/prisma/client";

import { prisma } from "./prisma";

/**
 * Host → store (tenant) resolution.
 *
 * Kept free of `server-only` so `src/proxy.ts` can import it too. The lookup is
 * cached in-memory for a short TTL because it runs on every proxied request and
 * on every store-scoped data access; correctness never depends on the cache
 * (a miss simply queries the database).
 */

/** Base domain for subdomain tenancy: `<slug>.cavazo.app`. */
export const ROOT_DOMAIN = process.env.ROOT_DOMAIN?.trim() || "cavazo.app";

/** Store served for localhost / the bare root domain (single-tenant default). */
export const DEFAULT_STORE_SLUG =
  process.env.DEFAULT_STORE_SLUG?.trim() || "cavazo";

const CACHE_TTL_MS = 60_000;

// Kept on the global object so every Next.js server bundle (pages, route
// handlers, server actions) shares one cache instance — otherwise
// `clearStoreCache()` in an action would not invalidate a page bundle's copy.
const globalStoreCache = globalThis as unknown as {
  __cavazoStoreCache?: Map<string, { store: Store | null; expiresAt: number }>;
};
const cache =
  globalStoreCache.__cavazoStoreCache ??
  (globalStoreCache.__cavazoStoreCache = new Map());

export type StoreOverrides = {
  storeId?: string | null;
  storeSlug?: string | null;
};

/**
 * Lowercases a host and strips the port and any `x-forwarded-host` list. Returns
 * an empty string for a missing host.
 */
export function normalizeHost(host: string | null | undefined): string {
  if (!host) {
    return "";
  }
  const first = host.split(",")[0]?.trim().toLowerCase() ?? "";
  // Strip `:port` (but leave bare IPv6 literals alone; they are not valid
  // tenants anyway).
  return first.replace(/:\d+$/, "");
}

function isLoopback(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/**
 * True for hosts that serve the platform itself (the bare root domain or
 * localhost), where the SaaS operator signs in. Store subdomains and custom
 * domains are not platform hosts.
 */
export function isPlatformHostName(host: string | null | undefined): boolean {
  const hostname = normalizeHost(host);
  return !hostname || hostname === ROOT_DOMAIN || isLoopback(hostname);
}

/**
 * Returns the tenant slug encoded in the host, or `null` when the host is the
 * bare root domain / not a known subdomain convention. Supports the configured
 * root domain plus `.localhost` and `.lvh.me` for local development.
 */
function subdomainSlug(hostname: string): string | null {
  if (hostname === ROOT_DOMAIN) {
    return null;
  }
  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    return hostname.split(".")[0] || null;
  }
  if (hostname.endsWith(".localhost")) {
    return hostname.slice(0, -".localhost".length).split(".")[0] || null;
  }
  if (hostname.endsWith(".lvh.me")) {
    return hostname.slice(0, -".lvh.me".length).split(".")[0] || null;
  }
  return null;
}

async function queryStore(
  hostname: string,
  overrides: StoreOverrides
): Promise<Store | null> {
  // Explicit overrides (development only; callers decide whether to trust them).
  if (overrides.storeId) {
    return prisma.store.findUnique({ where: { id: overrides.storeId } });
  }
  if (overrides.storeSlug) {
    return prisma.store.findUnique({ where: { slug: overrides.storeSlug } });
  }
  if (!hostname) {
    return null;
  }

  // Custom domain wins over subdomain interpretation, but only once the
  // provider has verified DNS/SSL (a pending mapping must not take over the
  // host yet).
  const byDomain = await prisma.store.findFirst({
    where: { domain: hostname, domainStatus: "VERIFIED" },
  });
  if (byDomain) {
    return byDomain;
  }

  const slug = subdomainSlug(hostname);
  if (slug) {
    return prisma.store.findUnique({ where: { slug } });
  }

  // Local development and the bare root domain fall back to the default store,
  // preserving single-tenant behavior until per-tenant storefronts exist.
  if (isLoopback(hostname) || hostname === ROOT_DOMAIN) {
    return prisma.store.findUnique({ where: { slug: DEFAULT_STORE_SLUG } });
  }

  return null;
}

/**
 * Resolves the store for a host (plus optional development overrides). Results
 * are cached by host/override key for `CACHE_TTL_MS`.
 */
export async function resolveStoreForHost(
  host: string | null | undefined,
  overrides: StoreOverrides = {}
): Promise<Store | null> {
  const hostname = normalizeHost(host);
  const key = overrides.storeId
    ? `id:${overrides.storeId}`
    : overrides.storeSlug
      ? `slug:${overrides.storeSlug}`
      : `host:${hostname}`;

  const now = performance.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.store;
  }

  const store = await queryStore(hostname, overrides);
  cache.set(key, { store, expiresAt: now + CACHE_TTL_MS });
  return store;
}

/**
 * Drops the resolution cache. Call after creating/renaming a store or changing
 * its domain so the new host resolves immediately.
 */
export function clearStoreCache(): void {
  cache.clear();
}

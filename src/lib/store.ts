import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";

import type { Store, StoreSettings } from "@/generated/prisma/client";

import { DEFAULT_CURRENCY } from "./format";
import { prisma } from "./prisma";
import {
  DEFAULT_STORE_SLUG,
  ROOT_DOMAIN,
  isPlatformHostName,
  resolveStoreForHost,
} from "./tenancy";

/**
 * Server-side store/tenant context.
 *
 * M11 resolves the tenant from the request host (`Host` / `x-forwarded-host`):
 * `<slug>.cavazo.app` and custom domains both work. In development, the
 * `x-store-id` / `x-store-slug` request headers override the host so multiple
 * stores can be exercised on localhost. See `src/lib/tenancy.ts` for the
 * resolver and its cache.
 */

export { DEFAULT_STORE_SLUG, ROOT_DOMAIN };

function firstHeader(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const first = value.split(",")[0]?.trim();
  return first || null;
}

function isDevelopment(): boolean {
  return process.env.NODE_ENV !== "production";
}

/**
 * Resolves the store from the request headers only. Shared by
 * `getCurrentStore` and the i18n request config (which must not call
 * `connection()`). Memoized per request.
 */
const resolveRequestStore = cache(async (): Promise<Store | null> => {
  const requestHeaders = await headers();
  const host =
    firstHeader(requestHeaders.get("x-forwarded-host")) ??
    firstHeader(requestHeaders.get("host"));

  // Development-only overrides (never trusted in production).
  const storeId = isDevelopment()
    ? firstHeader(requestHeaders.get("x-store-id"))
    : null;
  const storeSlug = isDevelopment()
    ? firstHeader(requestHeaders.get("x-store-slug"))
    : null;

  return resolveStoreForHost(host, { storeId, storeSlug });
});

/**
 * Resolves the store for the current request. `connection()` excludes store
 * data from the static shell; the result is memoized per request.
 */
export const getCurrentStore = cache(async (): Promise<Store | null> => {
  await connection();
  return resolveRequestStore();
});

/**
 * Branding/settings for the current store, or `null` when unset. Memoized per
 * request.
 */
export const getStoreSettings = cache(
  async (): Promise<StoreSettings | null> => {
    const store = await getCurrentStore();
    if (!store) {
      return null;
    }
    return prisma.storeSettings.findUnique({ where: { storeId: store.id } });
  }
);

/**
 * The store's configured ISO currency, falling back to USD when settings are
 * missing. Memoized per request; pass the result to `formatPrice`.
 */
export const getStoreCurrency = cache(async (): Promise<string> => {
  const settings = await getStoreSettings();
  return settings?.currency ?? DEFAULT_CURRENCY;
});

/**
 * True when the current request resolves to the platform's default store
 * (`DEFAULT_STORE_SLUG`), as opposed to a customer store.
 */
export async function isDefaultStore(): Promise<boolean> {
  const store = await getCurrentStore();
  return store?.slug === DEFAULT_STORE_SLUG;
}

/**
 * The store's display name for chrome/metadata: explicit branding name, else the
 * store name, else the Cavazo default.
 */
export const getBrandName = cache(async (): Promise<string> => {
  const [store, settings] = await Promise.all([
    getCurrentStore(),
    getStoreSettings(),
  ]);
  return settings?.brandName?.trim() || store?.name || "Cavazo";
});

/**
 * True when the current request is on a platform host (root domain or
 * localhost). Used by login to allow the platform operator to sign in.
 */
export async function isPlatformRequest(): Promise<boolean> {
  const requestHeaders = await headers();
  const host =
    firstHeader(requestHeaders.get("x-forwarded-host")) ??
    firstHeader(requestHeaders.get("host"));
  return isPlatformHostName(host);
}

/**
 * Like `getCurrentStore`, but throws when no store is configured. Intended for
 * server actions and guards that cannot proceed without a tenant.
 */
export async function requireStore(): Promise<Store> {
  const store = await getCurrentStore();
  if (!store) {
    throw new Error(
      "No store resolved for this host. Check ROOT_DOMAIN / the store's domain."
    );
  }
  return store;
}

/**
 * Store availability: re-exported from `./store-status` so guards and the proxy
 * share one rule set.
 */
export { isStoreActive, isStoreBlocked } from "./store-status";

/**
 * Absolute base URL for the current store, used for metadata and email links.
 * A verified custom domain wins (it is the canonical public URL); otherwise the
 * current request host is used (subdomain or localhost), falling back to
 * `APP_URL`.
 */
export async function getStoreBaseUrl(): Promise<string> {
  const store = await getCurrentStore();

  if (store?.domain && store.domainStatus === "VERIFIED") {
    return `https://${store.domain}`;
  }

  const requestHeaders = await headers();
  const host =
    firstHeader(requestHeaders.get("x-forwarded-host")) ??
    firstHeader(requestHeaders.get("host"));

  if (host) {
    const isLocal =
      host.includes("localhost") ||
      host.startsWith("127.") ||
      host.startsWith("[::1]");
    const proto =
      firstHeader(requestHeaders.get("x-forwarded-proto")) ??
      (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }

  if (store) {
    return `https://${store.slug}.${ROOT_DOMAIN}`;
  }

  const explicit = process.env.APP_URL;
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  return "http://localhost:3000";
}

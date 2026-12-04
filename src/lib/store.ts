import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";

import type { Store } from "@/generated/prisma/client";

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
 * Resolves the store for the current request. Memoized per request so the many
 * data-access calls in a single render share one lookup.
 */
export const getCurrentStore = cache(async (): Promise<Store | null> => {
  // Store resolution depends on the request host. Exclude it (and everything
  // downstream) from the static shell so build-time prerendering never bakes a
  // default store's data into a tenant's page.
  await connection();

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

/** A store can transact only while it is active or on trial. */
export function isStoreActive(store: Pick<Store, "status">): boolean {
  return store.status === "ACTIVE" || store.status === "TRIAL";
}

/**
 * Absolute base URL for the current store, used for metadata and email links.
 * A custom domain wins (it is the canonical public URL); otherwise the current
 * request host is used (subdomain or localhost), falling back to `APP_URL`.
 */
export async function getStoreBaseUrl(): Promise<string> {
  const store = await getCurrentStore();

  if (store?.domain) {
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

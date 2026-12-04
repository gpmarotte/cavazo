import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { decrypt, SESSION_COOKIE } from "@/lib/session";
import { isStoreBlocked } from "@/lib/store-status";
import { normalizeHost, resolveStoreForHost } from "@/lib/tenancy";

/**
 * Locale negotiation, tenant resolution and route protection (optimistic
 * checks).
 *
 * 1. `next-intl` redirects unprefixed paths (`/catalog`) to a locale-prefixed
 *    one (`/en/catalog`) based on the NEXT_LOCALE cookie or Accept-Language.
 * 2. The store is resolved from the `Host` header (subdomain or custom domain)
 *    and a suspended/past-due store is redirected to the subscription page.
 * 3. The auth checks run on the locale-stripped path and only read the signed
 *    session cookie — they never touch the database.
 *
 * Route layout (route groups are stripped from the URL; `[locale]` is the
 * first segment of every path):
 *   - Public:   `/`, `/login`, `/signup`, `/signup/verify`, `/catalog`,
 *               `/catalog/[id]`, `/subscription`
 *   - Customer: `/cart`, `/orders`, `/orders/[id]`   (role: CUSTOMER)
 *   - Admin:    `/admin`, `/admin/products`, ...     (role: STORE_ADMIN)
 *   - Platform: `/platform`, `/platform/stores`, ... (role: PLATFORM_ADMIN)
 */

const handleI18nRouting = createMiddleware(routing);

const ADMIN_PREFIX = "/admin";
const PLATFORM_PREFIX = "/platform";
const CUSTOMER_PREFIXES = ["/cart", "/orders"];
const SUBSCRIPTION_PATH = "/subscription";

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isDevelopment(): boolean {
  return process.env.NODE_ENV !== "production";
}

export async function proxy(request: NextRequest) {
  const i18nResponse = handleI18nRouting(request);
  if (i18nResponse.status >= 300 && i18nResponse.status < 400) {
    return i18nResponse;
  }

  const { pathname } = request.nextUrl;
  const [, firstSegment = ""] = pathname.split("/");
  const locale = hasLocale(routing.locales, firstSegment)
    ? firstSegment
    : routing.defaultLocale;
  const path = pathname.slice(`/${locale}`.length) || "/";
  const localized = (target: string) =>
    new URL(`/${locale}${target === "/" ? "" : target}`, request.url);

  // Resolve the tenant from the Host header. In development, `x-store-id` /
  // `x-store-slug` let a single localhost serve any store.
  let store: Awaited<ReturnType<typeof resolveStoreForHost>> = null;
  try {
    const host = normalizeHost(
      request.headers.get("x-forwarded-host") ?? request.headers.get("host")
    );
    store = await resolveStoreForHost(host, {
      storeId: isDevelopment() ? request.headers.get("x-store-id") : null,
      storeSlug: isDevelopment() ? request.headers.get("x-store-slug") : null,
    });
  } catch (error) {
    // A database hiccup must not take down locale routing / static assets.
    console.error("[proxy] Failed to resolve store:", error);
  }

  // Suspended / past-due stores only see the subscription page. A PAST_DUE
  // store stays available inside its billing grace window; an expired trial is
  // treated as inactive. The platform console stays reachable so the operator
  // can manage an inactive store.
  if (
    store &&
    isStoreBlocked(store) &&
    !matchesPrefix(path, SUBSCRIPTION_PATH) &&
    !matchesPrefix(path, PLATFORM_PREFIX)
  ) {
    return NextResponse.redirect(localized(SUBSCRIPTION_PATH));
  }

  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  // A session minted for another store must not authenticate this one.
  const effectiveSession =
    store && session?.storeId && session.storeId !== store.id ? null : session;

  const isAdminRoute = matchesPrefix(path, ADMIN_PREFIX);
  const isPlatformRoute = matchesPrefix(path, PLATFORM_PREFIX);
  const isCustomerRoute = CUSTOMER_PREFIXES.some((prefix) =>
    matchesPrefix(path, prefix)
  );

  // Admin area: requires an authenticated store admin.
  if (isAdminRoute) {
    if (!effectiveSession?.userId) {
      return NextResponse.redirect(localized("/login"));
    }
    if (effectiveSession.role !== "STORE_ADMIN") {
      return NextResponse.redirect(localized("/"));
    }
  }

  // Platform console: requires the SaaS operator (a user with no store).
  if (isPlatformRoute) {
    if (!effectiveSession?.userId) {
      return NextResponse.redirect(localized("/login"));
    }
    if (effectiveSession.role !== "PLATFORM_ADMIN") {
      return NextResponse.redirect(localized("/"));
    }
  }

  // Customer area: requires any authenticated user.
  if (isCustomerRoute && !effectiveSession?.userId) {
    return NextResponse.redirect(localized("/login"));
  }

  // Already-authenticated users don't need the login or signup pages. The
  // verification landing page stays reachable: the link may have been opened
  // on a device that is already signed in.
  if ((path === "/login" || path === "/signup") && effectiveSession?.userId) {
    const home =
      effectiveSession.role === "PLATFORM_ADMIN"
        ? "/platform"
        : effectiveSession.role === "STORE_ADMIN"
          ? "/admin"
          : "/";
    return NextResponse.redirect(localized(home));
  }

  return i18nResponse;
}

export const config = {
  matcher: [
    // Run on everything except Next internals and static assets. `.*\..*`
    // skips any path whose last segment has a file extension (e.g.
    // `/images/landing/hero1.jpg`), which must be served from `public/` and
    // must not be locale-redirected by next-intl.
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)",
  ],
};

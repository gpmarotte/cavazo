import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { decrypt, SESSION_COOKIE } from "@/lib/session";

/**
 * Locale negotiation and route protection (optimistic checks).
 *
 * 1. `next-intl` redirects unprefixed paths (`/catalog`) to a locale-prefixed
 *    one (`/en/catalog`) based on the NEXT_LOCALE cookie or Accept-Language.
 * 2. The auth checks run on the locale-stripped path and only read the signed
 *    session cookie — they never touch the database.
 *
 * Route layout (route groups are stripped from the URL; `[locale]` is the
 * first segment of every path):
 *   - Public:   `/`, `/login`, `/signup`, `/signup/verify`, `/catalog`,
 *               `/catalog/[id]`
 *   - Customer: `/cart`, `/orders`, `/orders/[id]`   (role: CUSTOMER)
 *   - Admin:    `/admin`, `/admin/products`, ...     (role: ADMIN)
 */

const handleI18nRouting = createMiddleware(routing);

const ADMIN_PREFIX = "/admin";
const CUSTOMER_PREFIXES = ["/cart", "/orders"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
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

  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  const isAdminRoute = matchesPrefix(path, ADMIN_PREFIX);
  const isCustomerRoute = CUSTOMER_PREFIXES.some((prefix) =>
    matchesPrefix(path, prefix)
  );

  // Admin area: requires an authenticated ADMIN.
  if (isAdminRoute) {
    if (!session?.userId) {
      return NextResponse.redirect(localized("/login"));
    }
    if (session.role !== "ADMIN") {
      return NextResponse.redirect(localized("/"));
    }
  }

  // Customer area: requires any authenticated user.
  if (isCustomerRoute && !session?.userId) {
    return NextResponse.redirect(localized("/login"));
  }

  // Already-authenticated users don't need the login or signup pages. The
  // verification landing page stays reachable: the link may have been opened
  // on a device that is already signed in.
  if ((path === "/login" || path === "/signup") && session?.userId) {
    return NextResponse.redirect(
      localized(session.role === "ADMIN" ? "/admin" : "/")
    );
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

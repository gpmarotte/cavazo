import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { decrypt, SESSION_COOKIE } from "@/lib/session";

/**
 * Route protection (optimistic checks).
 *
 * The Proxy runs before rendering and only reads the signed session cookie —
 * it never touches the database, so it stays cheap. It is the first line of
 * defense; server components and API handlers must still re-verify the session
 * (and role) close to the data.
 *
 * Route layout (route groups are stripped from the URL):
 *   - Public:   `/`, `/login`, future `/catalog`, `/catalog/[id]`
 *   - Customer: `/cart`, `/orders`, `/orders/[id]`   (role: CUSTOMER)
 *   - Admin:    `/admin`, `/admin/products`, ...     (role: ADMIN)
 */

const ADMIN_PREFIX = "/admin";
const CUSTOMER_PREFIXES = ["/cart", "/orders"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  const isAdminRoute = matchesPrefix(pathname, ADMIN_PREFIX);
  const isCustomerRoute = CUSTOMER_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix)
  );

  // Admin area: requires an authenticated ADMIN.
  if (isAdminRoute) {
    if (!session?.userId) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Customer area: requires any authenticated user.
  if (isCustomerRoute && !session?.userId) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Already-authenticated users don't need the login page.
  if (pathname === "/login" && session?.userId) {
    return NextResponse.redirect(
      new URL(session.role === "ADMIN" ? "/admin" : "/", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Run on everything except Next internals and static assets.
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};

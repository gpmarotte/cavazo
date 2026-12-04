import "server-only";

import { redirect } from "next/navigation";

import type { Role } from "@/generated/prisma/enums";

import { getCurrentUser } from "./auth";

/**
 * Guards for server components and Server Actions.
 *
 * These throw a redirect to `/login` (or `/`) rather than returning, so they
 * are meant for page/render-time checks. API Route Handlers should instead
 * call `getSession()` / `getCurrentUser()` and return 401/403 responses.
 *
 * Both guards read the role from the database, not from the JWT: demoting an
 * admin must revoke access immediately, without waiting for the signed session
 * to expire (a promotion still takes effect for the Proxy on the next sign-in).
 */

/**
 * Requires an authenticated user. Redirects to `/login` otherwise and returns
 * the current user when signed in.
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Requires an authenticated user with the given role. Redirects to `/login`
 * when unauthenticated, or to `/` when authenticated but lacking the role.
 */
export async function requireRole(role: Role) {
  const user = await requireAuth();
  if (user.role !== role) {
    redirect("/");
  }
  return user;
}

/**
 * Requires the SaaS operator (a user with no store). Redirects to `/login` when
 * unauthenticated and to `/` when signed in as a store user.
 */
export async function requirePlatformAdmin() {
  const user = await requireAuth();
  if (user.role !== "PLATFORM_ADMIN") {
    redirect("/");
  }
  return user;
}

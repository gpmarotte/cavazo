import "server-only";

import { redirect } from "next/navigation";

import type { Role } from "@/generated/prisma/enums";

import { getSession } from "./auth";

/**
 * Guards for server components and Server Actions.
 *
 * These throw a redirect to `/login` (or `/`) rather than returning, so they
 * are meant for page/render-time checks. API Route Handlers should instead
 * call `getSession()` / `getCurrentUser()` and return 401/403 responses.
 */

/**
 * Requires an authenticated user. Redirects to `/login` otherwise and returns
 * the session payload when the user is signed in.
 */
export async function requireAuth() {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }
  return session;
}

/**
 * Requires an authenticated user with the given role. Redirects to `/login`
 * when unauthenticated, or to `/` when authenticated but lacking the role.
 */
export async function requireRole(role: Role) {
  const session = await requireAuth();
  if (session.role !== role) {
    redirect("/");
  }
  return session;
}

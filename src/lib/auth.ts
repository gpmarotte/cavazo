import "server-only";

import { cookies } from "next/headers";

import type { Role } from "@/generated/prisma/enums";

import { prisma } from "./prisma";
import { decrypt, SESSION_COOKIE, type SessionPayload } from "./session";

/**
 * A minimal, safe-to-serialize representation of the current user.
 */
export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  /** Owning store. `null` for a platform super-admin (not built yet). */
  storeId: string | null;
};

/**
 * Reads and verifies the session from the request cookie (optimistic check).
 * Returns `null` when there is no valid session.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  return decrypt(cookie);
}

/**
 * Resolves the current user from the database. Returns `null` when the session
 * is missing/invalid or the user no longer exists. Use this for secure,
 * data-adjacent checks (the database is the source of truth for the role).
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session?.userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, storeId: true },
  });

  return user ?? null;
}

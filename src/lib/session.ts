import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import type { Role } from "@/generated/prisma/enums";

/**
 * Name of the httpOnly cookie that stores the signed session JWT.
 */
export const SESSION_COOKIE = "cavazo_session";

/**
 * Maximum session lifetime. Kept in sync with the JWT `exp` claim.
 */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Minimal, signed session payload. Embeds the user's role so that both the
 * Proxy (optimistic checks) and server components can authorize without a
 * database round-trip. Deliberately excludes the password hash and any other
 * sensitive fields.
 */
export type SessionPayload = {
  userId: string;
  role: Role;
  email: string;
  name: string | null;
  /** Owning store. `null` for a platform super-admin (not built yet). */
  storeId: string | null;
};

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a session payload into a JWT.
 */
export async function encrypt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Verifies a session JWT and returns its payload, or `null` if the token is
 * missing, malformed, or expired. Returns `null` rather than throwing so
 * callers can treat any failure as "not authenticated".
 */
export async function decrypt(
  session: string | undefined
): Promise<SessionPayload | null> {
  if (!session) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(session, getSecretKey(), {
      algorithms: ["HS256"],
    });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Sets the session cookie on the response.
 */
export async function createSession(payload: SessionPayload): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  const session = await encrypt(payload);
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

/**
 * Deletes the session cookie (used on logout).
 */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

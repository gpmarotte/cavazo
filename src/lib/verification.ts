import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "./prisma";

/**
 * Email verification token helpers.
 *
 * The raw token only ever exists in the emailed URL and in the browser; the
 * database stores a SHA-256 hash. Tokens are single-use and expire after 24
 * hours. A pending signup lives in `EmailVerificationToken` until the user
 * opens the link and sets a password, so no `User` row (and no unusable
 * password hash) is created for addresses that never confirm.
 */

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

/** Minimum delay between two verification emails for the same address. */
export const RESEND_COOLDOWN_MS = 1000 * 60;

export function hashVerificationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Replaces any pending token for the address with a fresh one and returns the
 * raw token to embed in the email link.
 */
export async function createVerificationToken(input: {
  email: string;
  name: string;
  storeId: string;
}): Promise<string> {
  const token = randomBytes(32).toString("base64url");

  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({
      where: { email: input.email, storeId: input.storeId },
    }),
    prisma.emailVerificationToken.create({
      data: {
        tokenHash: hashVerificationToken(token),
        email: input.email,
        name: input.name,
        storeId: input.storeId,
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);

  return token;
}

/**
 * Returns the pending signup for a raw token, or `null` when it is unknown or
 * expired. Expired rows are removed on read.
 */
export async function findVerificationToken(token: string): Promise<{
  id: string;
  email: string;
  name: string;
  storeId: string;
} | null> {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashVerificationToken(token) },
    select: { id: true, email: true, name: true, storeId: true, expiresAt: true },
  });

  if (!record) {
    return null;
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return null;
  }

  return {
    id: record.id,
    email: record.email,
    name: record.name,
    storeId: record.storeId,
  };
}

/**
 * Deletes a token after it has been used (or invalidated).
 */
export async function deleteVerificationToken(id: string): Promise<void> {
  await prisma.emailVerificationToken.deleteMany({ where: { id } });
}

export class InvalidVerificationTokenError extends Error {}

export class EmailAlreadyRegisteredError extends Error {}

/**
 * Consumes a verification token and creates the customer account in one
 * transaction: the token is deleted iff the user insert succeeds, so a token
 * can never be used twice. Throws the two domain errors above for the caller
 * to translate into message keys.
 */
export async function consumeVerificationToken(input: {
  token: string;
  passwordHash: string;
}): Promise<{ id: string; email: string; name: string | null; storeId: string | null }> {
  const pending = await findVerificationToken(input.token);
  if (!pending) {
    throw new InvalidVerificationTokenError();
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findFirst({
        where: { email: pending.email, storeId: pending.storeId },
        select: { id: true },
      });
      if (existing) {
        throw new EmailAlreadyRegisteredError();
      }

      const user = await tx.user.create({
        data: {
          email: pending.email,
          name: pending.name,
          passwordHash: input.passwordHash,
          role: "CUSTOMER",
          storeId: pending.storeId,
          emailVerifiedAt: new Date(),
        },
        select: { id: true, email: true, name: true, storeId: true },
      });

      // Single use: deleting the row here also invalidates any concurrent
      // request that read the same token first.
      await tx.emailVerificationToken.deleteMany({ where: { id: pending.id } });

      return user;
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      // A user was created for this email between the lookup and the insert.
      await deleteVerificationToken(pending.id);
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

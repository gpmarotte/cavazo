"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";

import {
  sendExistingAccountEmail,
  sendVerificationEmail,
} from "./email";
import { prisma } from "./prisma";
import { createSession } from "./session";
import { getCurrentStore, getStoreBaseUrl } from "./store";
import {
  consumeVerificationToken,
  createVerificationToken,
  EmailAlreadyRegisteredError,
  InvalidVerificationTokenError,
  RESEND_COOLDOWN_MS,
} from "./verification";

export type SignupState = {
  error?: string;
  success?: boolean;
};

export type VerifyState = {
  error?: string;
};

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt truncates beyond 72 bytes
const MAX_NAME_LENGTH = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: FormDataEntryValue | null): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function readLocale(value: FormDataEntryValue | null): "en" | "es" {
  return value === "en" ? "en" : "es";
}

/**
 * Step 1 of signup: collect email + name and email a verification link.
 *
 * Always reports success for a well-formed address so the response cannot be
 * used to discover which emails are registered. If the address already has an
 * account, the owner gets a "you already have an account" email instead of a
 * verification link.
 */
export async function signup(
  _prev: SignupState,
  formData: FormData
): Promise<SignupState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(formData.get("email"));
  const locale = readLocale(formData.get("locale"));

  if (!name) {
    return { error: "nameRequired" };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: "nameTooLong" };
  }
  if (!email) {
    return { error: "emailRequired" };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "invalidEmail" };
  }

  const store = await getCurrentStore();
  if (!store) {
    return { error: "unknown" };
  }

  const existing = await prisma.user.findFirst({
    where: { email, storeId: store.id },
    select: { id: true, name: true, passwordHash: true },
  });
  if (existing && existing.passwordHash !== null) {
    await sendExistingAccountEmail({ to: email, locale }).catch(() => undefined);
    return { success: true };
  }

  // Throttle repeat submissions for the same address.
  const recent = await prisma.emailVerificationToken.findFirst({
    where: {
      email,
      storeId: store.id,
      createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) },
    },
    select: { id: true },
  });
  if (recent) {
    return { success: true };
  }

  const token = await createVerificationToken({
    email,
    name: existing?.name ?? name,
    storeId: store.id,
    userId: existing?.id,
  });
  const verificationUrl = `${await getStoreBaseUrl()}/${locale}/signup/verify?token=${encodeURIComponent(token)}`;

  const result = await sendVerificationEmail({
    to: email,
    name: existing?.name ?? name,
    url: verificationUrl,
    locale,
  });

  if (!result.ok) {
    // Remove the token so the user can retry immediately once email is fixed.
    await prisma.emailVerificationToken.deleteMany({
      where: { email, storeId: store.id },
    });
    return { error: "emailSendFailed" };
  }

  return { success: true };
}

/**
 * Step 2 of signup: the user opened the verification link and chose a
 * password. Creates the account, marks the email verified, signs the user in,
 * and sends them to the storefront.
 */
export async function completeSignup(
  _prev: VerifyState,
  formData: FormData
): Promise<VerifyState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!token) {
    return { error: "invalidVerificationLink" };
  }
  if (!password) {
    return { error: "passwordRequired" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: "passwordTooShort" };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { error: "passwordTooLong" };
  }
  if (password !== confirmPassword) {
    return { error: "passwordMismatch" };
  }

  let user: {
    id: string;
    email: string;
    name: string | null;
    storeId: string | null;
  };

  try {
    const passwordHash = await hash(password, 12);
    user = await consumeVerificationToken({ token, passwordHash });
  } catch (error) {
    if (error instanceof InvalidVerificationTokenError) {
      return { error: "invalidVerificationLink" };
    }
    if (error instanceof EmailAlreadyRegisteredError) {
      return { error: "emailAlreadyRegistered" };
    }

    console.error("[signup] Failed to create account:", error);
    return { error: "unknown" };
  }

  await createSession({
    userId: user.id,
    role: "CUSTOMER",
    email: user.email,
    name: user.name,
    storeId: user.storeId,
  });

  redirect("/");
}

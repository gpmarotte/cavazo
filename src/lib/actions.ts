"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";

import { prisma } from "./prisma";
import { createSession, deleteSession } from "./session";
import { getCurrentStore } from "./store";

export type LoginState = {
  error?: string;
};

/**
 * Credentials login. Verifies email + password against the database and, on
 * success, creates a signed session cookie before redirecting based on role.
 */
export async function login(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "credentialsRequired" };
  }

  const store = await getCurrentStore();
  if (!store) {
    return { error: "invalidCredentials" };
  }

  const user = await prisma.user.findFirst({
    where: { email, storeId: store.id },
  });

  // Return the same message for a missing user and a wrong password so the
  // response does not reveal whether an email is registered.
  if (!user || !(await compare(password, user.passwordHash))) {
    return { error: "invalidCredentials" };
  }

  // Only checked after the password matches, so the message doesn't leak
  // whether an address is registered to someone who doesn't know the password.
  if (!user.emailVerifiedAt) {
    return { error: "emailNotVerified" };
  }

  await createSession({
    userId: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    storeId: user.storeId,
  });

  redirect(user.role === "ADMIN" ? "/admin" : "/");
}

/**
 * Signs the current user out and returns them to the login page.
 */
export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

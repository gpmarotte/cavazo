"use client";

import { resetUserPassword } from "@/lib/user-actions";

import { PasswordResetControl } from "../PasswordResetControl";

export function ResetUserPasswordButton({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  return (
    <PasswordResetControl
      email={email}
      onReset={(password) => resetUserPassword(userId, password)}
    />
  );
}

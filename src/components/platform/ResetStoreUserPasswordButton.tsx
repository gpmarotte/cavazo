"use client";

import { resetStoreUserPassword } from "@/lib/platform-actions";

import { PasswordResetControl } from "../PasswordResetControl";

export function ResetStoreUserPasswordButton({
  storeId,
  userId,
  email,
  size = "xs",
  fullWidth = false,
  ariaLabel,
}: {
  storeId: string;
  userId: string;
  email: string;
  size?: "xs" | "sm";
  fullWidth?: boolean;
  ariaLabel?: string;
}) {
  return (
    <PasswordResetControl
      email={email}
      onReset={(password) =>
        resetStoreUserPassword(storeId, userId, password)
      }
      size={size}
      fullWidth={fullWidth}
      ariaLabel={ariaLabel}
    />
  );
}

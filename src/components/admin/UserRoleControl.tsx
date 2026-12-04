"use client";

import { useState } from "react";
import { Select } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";

import type { Role } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import { updateUserRole } from "@/lib/user-actions";

const ROLES: Role[] = ["CUSTOMER", "STORE_ADMIN"];

/**
 * Role switcher for a single account. Changing the value persists it
 * server-side, shows a notification, and refreshes the list.
 */
export function UserRoleControl({
  userId,
  email,
  currentRole,
}: {
  userId: string;
  email: string;
  currentRole: Role;
}) {
  const router = useRouter();
  const t = useTranslations("AdminUsers");
  const tErrors = useTranslations("Errors");
  const [value, setValue] = useState<Role>(currentRole);
  const [pending, setPending] = useState(false);

  const handle = async (next: string | null) => {
    const role = next as Role | null;
    if (!role || role === value) {
      return;
    }

    const previous = value;
    setValue(role);
    setPending(true);
    const result = await updateUserRole(userId, role);
    setPending(false);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("roleUpdatedTitle"),
        message: t("roleUpdatedMessage", {
          email,
          role: t(role === "STORE_ADMIN" ? "roleAdmin" : "roleCustomer"),
        }),
      });
      router.refresh();
    } else {
      setValue(previous);
      notifications.show({
        color: "red",
        title: t("roleUpdateFailedTitle"),
        message: tErrors(result.error),
      });
    }
  };

  return (
    <Select
      aria-label={t("changeRole", { email })}
      data={ROLES.map((role) => ({
        value: role,
        label: t(role === "STORE_ADMIN" ? "roleAdmin" : "roleCustomer"),
      }))}
      value={value}
      onChange={handle}
      disabled={pending}
      allowDeselect={false}
      size="xs"
      w={130}
    />
  );
}

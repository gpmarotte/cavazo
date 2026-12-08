"use client";

import { useState } from "react";
import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconMailForward } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { sendUserVerificationEmail } from "@/lib/user-actions";

/**
 * Sends (or resends) the verification link to a passwordless account created
 * by an admin. Opening the link is what lets the invitee choose a password.
 */
export function SendVerificationEmailButton({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("SendVerificationEmail");
  const tErrors = useTranslations("Errors");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    setSending(true);
    const result = await sendUserVerificationEmail(userId, locale);
    setSending(false);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("sentTitle"),
        message: t("sentMessage", { email }),
      });
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: t("failedTitle"),
        message: tErrors(result.error),
      });
    }
  };

  return (
    <Button
      variant="light"
      leftSection={<IconMailForward size={16} />}
      onClick={handleSend}
      loading={sending}
    >
      {t("button")}
    </Button>
  );
}

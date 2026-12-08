"use client";

import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deleteUser } from "@/lib/user-actions";

/**
 * Delete action with a confirmation dialog. Deleting is only offered for
 * accounts without order history (the server enforces the same rule).
 */
export function DeleteUserButton({
  userId,
  email,
  size = "xs",
  redirectTo,
}: {
  userId: string;
  email: string;
  size?: "xs" | "sm";
  /** Navigate here after deletion (e.g. back to the list from a detail page). */
  redirectTo?: string;
}) {
  const router = useRouter();
  const t = useTranslations("DeleteUser");
  const tErrors = useTranslations("Errors");
  const [opened, { open, close }] = useDisclosure(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteUser(userId);
    setDeleting(false);
    close();

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("deletedTitle"),
        message: t("deletedMessage", { email }),
      });
      if (redirectTo) {
        router.push(redirectTo);
      }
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
    <>
      <Button
        variant="subtle"
        color="red"
        size={size}
        leftSection={<IconTrash size={14} />}
        onClick={open}
      >
        {t("button")}
      </Button>

      <Modal opened={opened} onClose={close} title={t("title")} centered size="sm">
        <Text size="sm">
          {t.rich("confirm", {
            email,
            strong: (chunks) => (
              <Text component="span" fw={600} inherit>
                {chunks}
              </Text>
            ),
          })}
        </Text>

        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={close}>
            {t("cancel")}
          </Button>
          <Button color="red" onClick={handleDelete} loading={deleting}>
            {t("button")}
          </Button>
        </Group>
      </Modal>
    </>
  );
}

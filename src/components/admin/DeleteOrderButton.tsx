"use client";

import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deleteOrder } from "@/lib/order-actions";

/**
 * Permanently deletes an order after a confirmation dialog, then returns to
 * the orders list.
 */
export function DeleteOrderButton({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: string;
}) {
  const router = useRouter();
  const t = useTranslations("AdminOrder");
  const tErrors = useTranslations("Errors");
  const [opened, { open, close }] = useDisclosure(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteOrder(orderId);
    setDeleting(false);
    close();

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("deletedTitle"),
        message: t("deletedMessage", { number: orderNumber }),
      });
      router.push("/admin/orders");
    } else {
      notifications.show({
        color: "red",
        title: t("deleteFailedTitle"),
        message: tErrors(result.error),
      });
    }
  };

  return (
    <>
      <Button
        color="red"
        variant="outline"
        leftSection={<IconTrash size={16} />}
        onClick={open}
      >
        {t("deleteButton")}
      </Button>

      <Modal
        opened={opened}
        onClose={close}
        title={t("deleteTitle")}
        centered
        size="sm"
      >
        <Text size="sm">
          {t.rich("deleteConfirm", {
            number: orderNumber,
            strong: (chunks) => (
              <Text component="span" fw={600} inherit>
                {chunks}
              </Text>
            ),
          })}
        </Text>

        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={close}>
            {t("deleteCancel")}
          </Button>
          <Button color="red" onClick={handleDelete} loading={deleting}>
            {t("deleteButton")}
          </Button>
        </Group>
      </Modal>
    </>
  );
}

"use client";

import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deletePurchaseOrder } from "@/lib/supplier-order-actions";

/** Delete action for a draft purchase order with confirmation. */
export function DeletePurchaseOrderButton({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: string;
}) {
  const router = useRouter();
  const t = useTranslations("DeletePurchaseOrder");
  const tErrors = useTranslations("Errors");
  const [opened, { open, close }] = useDisclosure(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deletePurchaseOrder(orderId);
    setDeleting(false);
    close();

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("deletedTitle"),
        message: t("deletedMessage", { number: orderNumber }),
      });
      router.push("/admin/purchases");
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: t("failedTitle"),
        message: tErrors(result.error, result.values),
      });
    }
  };

  return (
    <>
      <Button
        variant="subtle"
        color="red"
        size="sm"
        leftSection={<IconTrash size={14} />}
        onClick={open}
      >
        {t("button")}
      </Button>

      <Modal opened={opened} onClose={close} title={t("title")} centered size="sm">
        <Text size="sm">{t("confirm", { number: orderNumber })}</Text>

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

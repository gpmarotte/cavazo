"use client";

import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { deleteCategory } from "@/lib/category-actions";

/** Delete action with confirmation and feedback for a catalog category. */
export function DeleteCategoryButton({
  categoryId,
  categoryName,
  size = "xs",
}: {
  categoryId: string;
  categoryName: string;
  size?: "xs" | "sm";
}) {
  const router = useRouter();
  const t = useTranslations("DeleteCategory");
  const tErrors = useTranslations("Errors");
  const [opened, { open, close }] = useDisclosure(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteCategory(categoryId);
    setDeleting(false);
    close();

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("deletedTitle"),
        message: t("deletedMessage", { name: categoryName }),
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
            name: categoryName,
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

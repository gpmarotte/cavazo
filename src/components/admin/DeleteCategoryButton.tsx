"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";

import { deleteCategory } from "@/lib/category-actions";

/** Delete action with confirmation and feedback for a catalog category. */
export function DeleteCategoryButton({
  categoryId,
  categoryName,
}: {
  categoryId: string;
  categoryName: string;
}) {
  const router = useRouter();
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
        title: "Category deleted",
        message: `“${categoryName}” was deleted. Its subcategories are now top-level.`,
      });
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: "Delete failed",
        message: result.error,
      });
    }
  };

  return (
    <>
      <Button
        variant="subtle"
        color="red"
        size="xs"
        leftSection={<IconTrash size={14} />}
        onClick={open}
      >
        Delete
      </Button>

      <Modal
        opened={opened}
        onClose={close}
        title="Delete category"
        centered
        size="sm"
      >
        <Text size="sm">
          Are you sure you want to delete{" "}
          <Text component="span" fw={600} inherit>
            {categoryName}
          </Text>
          ? Its subcategories will become top-level categories. Products assigned
          to it must be reassigned first.
        </Text>

        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={close}>
            Cancel
          </Button>
          <Button color="red" onClick={handleDelete} loading={deleting}>
            Delete
          </Button>
        </Group>
      </Modal>
    </>
  );
}

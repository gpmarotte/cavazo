"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";

import { deleteProduct } from "@/lib/admin-actions";

/**
 * Delete action with a confirmation dialog. Deletes the product server-side,
 * shows a notification, and refreshes the current route so the list updates.
 */
export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const router = useRouter();
  const [opened, { open, close }] = useDisclosure(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteProduct(productId);
    setDeleting(false);
    close();

    if (result.ok) {
      notifications.show({
        color: "green",
        title: "Product deleted",
        message: `“${productName}” was deleted.`,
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
        title="Delete product"
        centered
        size="sm"
      >
        <Text size="sm">
          Are you sure you want to delete{" "}
          <Text component="span" fw={600} inherit>
            {productName}
          </Text>
          ? This cannot be undone.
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

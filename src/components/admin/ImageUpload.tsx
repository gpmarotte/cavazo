"use client";

import { useState } from "react";
import { ActionIcon, Group, Image, Stack, Text } from "@mantine/core";
import { Dropzone, type FileWithPath } from "@mantine/dropzone";
import { notifications } from "@mantine/notifications";
import { IconPhoto, IconTrash, IconUpload, IconX } from "@tabler/icons-react";

import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/images";
import { requestImageUpload } from "@/lib/upload-actions";

/**
 * Product image picker. Shows the current image with a remove button and a
 * dropzone that uploads a new file directly to R2, then reports the public URL
 * back through `onChange`.
 */
export function ImageUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleDrop = async (files: FileWithPath[]) => {
    const file = files[0];
    if (!file) {
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      notifications.show({
        color: "red",
        title: "Image too large",
        message: "Images must be 5 MB or smaller.",
      });
      return;
    }

    setUploading(true);
    try {
      const result = await requestImageUpload(file.type);
      if (!result.ok) {
        notifications.show({
          color: "red",
          title: "Upload failed",
          message: result.error,
        });
        return;
      }

      const response = await fetch(result.uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!response.ok) {
        throw new Error(`Upload returned ${response.status}`);
      }

      onChange(result.publicUrl);
      notifications.show({
        color: "green",
        title: "Image uploaded",
        message: "The image was uploaded successfully.",
      });
    } catch {
      notifications.show({
        color: "red",
        title: "Upload failed",
        message: "Could not upload the image. Please try again.",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Stack gap="xs">
      {value ? (
        <div style={{ position: "relative", width: 240 }}>
          <Image
            src={value}
            alt="Product image"
            radius="md"
            fit="cover"
            height={200}
            width={240}
          />
          <ActionIcon
            variant="filled"
            color="red"
            radius="xl"
            size="sm"
            style={{ position: "absolute", top: 8, right: 8 }}
            onClick={() => onChange("")}
            aria-label="Remove image"
          >
            <IconTrash size={14} />
          </ActionIcon>
        </div>
      ) : null}

      <Dropzone
        onDrop={handleDrop}
        maxSize={MAX_IMAGE_BYTES}
        accept={ALLOWED_IMAGE_TYPES}
        loading={uploading}
        multiple={false}
      >
        <Group justify="center" gap="xl" mih={120} style={{ pointerEvents: "none" }}>
          <Dropzone.Accept>
            <IconUpload size={44} stroke={1.5} />
          </Dropzone.Accept>
          <Dropzone.Reject>
            <IconX size={44} stroke={1.5} />
          </Dropzone.Reject>
          <Dropzone.Idle>
            <IconPhoto size={44} stroke={1.5} />
          </Dropzone.Idle>
          <div>
            <Text size="sm" fw={500}>
              {value ? "Replace image" : "Add an image"}
            </Text>
            <Text size="xs" c="dimmed" mt={6}>
              Drag an image here or click to select. JPEG, PNG or WebP, up to 5 MB.
            </Text>
          </div>
        </Group>
      </Dropzone>
    </Stack>
  );
}

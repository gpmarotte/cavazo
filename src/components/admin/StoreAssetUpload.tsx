"use client";

import { useState } from "react";
import {
  ActionIcon,
  Group,
  Image,
  Stack,
  Text,
} from "@mantine/core";
import { Dropzone, type FileWithPath } from "@mantine/dropzone";
import { notifications } from "@mantine/notifications";
import { IconPhoto, IconTrash, IconUpload, IconX } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/images";
import {
  requestStoreAssetUpload,
  type StoreAssetKind,
} from "@/lib/upload-actions";

import adminClasses from "./admin.module.css";

/**
 * Branding-asset picker (logo / favicon / hero). Uploads straight to R2 under a
 * per-store key and reports the public URL through `onChange`.
 */
export function StoreAssetUpload({
  kind,
  label,
  help,
  value,
  onChange,
  previewHeight = 120,
}: {
  kind: StoreAssetKind;
  label: string;
  help?: string;
  value: string;
  onChange: (url: string) => void;
  previewHeight?: number;
}) {
  const t = useTranslations("ImageUpload");
  const tErrors = useTranslations("Errors");
  const [uploading, setUploading] = useState(false);

  const handleDrop = async (files: FileWithPath[]) => {
    const file = files[0];
    if (!file) {
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      notifications.show({
        color: "red",
        title: t("tooLargeTitle"),
        message: t("tooLargeMessage"),
      });
      return;
    }

    setUploading(true);
    try {
      const result = await requestStoreAssetUpload(kind, file.type);
      if (!result.ok) {
        notifications.show({
          color: "red",
          title: t("uploadFailedTitle"),
          message: tErrors(result.error),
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
        title: t("uploadedTitle"),
        message: t("uploadedMessage"),
      });
    } catch {
      notifications.show({
        color: "red",
        title: t("uploadFailedTitle"),
        message: t("uploadFailedMessage"),
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Stack gap={6}>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      {help ? (
        <Text size="xs" className={adminClasses.muted}>
          {help}
        </Text>
      ) : null}

      {value ? (
        <div style={{ position: "relative", width: "fit-content" }}>
          <Image
            src={value}
            alt={label}
            radius="md"
            fit="contain"
            height={previewHeight}
            w="auto"
          />
          <ActionIcon
            variant="filled"
            color="red"
            radius="xl"
            size="sm"
            style={{ position: "absolute", top: 6, right: 6 }}
            onClick={() => onChange("")}
            aria-label={t("remove")}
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
        <Group justify="center" gap="md" mih={88} style={{ pointerEvents: "none" }}>
          <Dropzone.Accept>
            <IconUpload size={32} stroke={1.5} />
          </Dropzone.Accept>
          <Dropzone.Reject>
            <IconX size={32} stroke={1.5} />
          </Dropzone.Reject>
          <Dropzone.Idle>
            <IconPhoto size={32} stroke={1.5} />
          </Dropzone.Idle>
          <Text size="sm" fw={500}>
            {value ? t("replace") : t("add")}
          </Text>
        </Group>
      </Dropzone>
    </Stack>
  );
}

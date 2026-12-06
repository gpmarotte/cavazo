"use client";

import { useState } from "react";
import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCopy } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { copyDemoCategories } from "@/lib/category-actions";

/**
 * Seeds the (empty) store's category list from the demo store and reports how
 * many categories and attribute fields were copied.
 */
export function CopyDemoCategoriesButton() {
  const router = useRouter();
  const t = useTranslations("CopyDemoCategories");
  const tErrors = useTranslations("Errors");
  const [copying, setCopying] = useState(false);

  const handleCopy = async () => {
    setCopying(true);
    const result = await copyDemoCategories();
    setCopying(false);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("copiedTitle"),
        message: t("copiedMessage", {
          categories: result.categoryCount,
          attributes: result.attributeCount,
        }),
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
      radius="md"
      leftSection={<IconCopy size={16} />}
      onClick={handleCopy}
      loading={copying}
    >
      {t("button")}
    </Button>
  );
}

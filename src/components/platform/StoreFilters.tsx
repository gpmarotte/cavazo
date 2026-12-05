"use client";

import { useState } from "react";
import { Button, Group, Select, TextInput } from "@mantine/core";
import { useTranslations } from "next-intl";

import type { StoreStatus } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";

const STATUSES: StoreStatus[] = ["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED"];

export function StoreFilters({
  initialSearch,
  initialStatus,
}: {
  initialSearch: string;
  initialStatus: StoreStatus | null;
}) {
  const router = useRouter();
  const t = useTranslations("Platform.stores");
  const tPlatform = useTranslations("Platform");
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState<string>(initialStatus ?? "ALL");

  const apply = () => {
    const params = new URLSearchParams();
    if (search.trim()) {
      params.set("q", search.trim());
    }
    if (status !== "ALL") {
      params.set("status", status);
    }
    const qs = params.toString();
    router.push(`/platform/stores${qs ? `?${qs}` : ""}`);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
    >
      <Group align="flex-end" gap="sm" wrap="wrap">
        <TextInput
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          style={{ minWidth: 240 }}
        />
        <Select
          label={t("status")}
          data={[
            { value: "ALL", label: t("filterAll") },
            ...STATUSES.map((value) => ({
              value,
              label: tPlatform(`status.${value}`),
            })),
          ]}
          value={status}
          onChange={(value) => setStatus(value ?? "ALL")}
          allowDeselect={false}
          style={{ minWidth: 180 }}
        />
        <Button type="submit" variant="default">
          {t("apply")}
        </Button>
      </Group>
    </form>
  );
}

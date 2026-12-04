"use client";

import { useState } from "react";
import {
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import type { PlanTier, StoreStatus } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import {
  deleteStore,
  renameStore,
  resetOwnerPassword,
  setStorePlan,
  setStoreStatus,
  type PlatformActionResult,
} from "@/lib/platform-actions";

const PLANS: PlanTier[] = ["FREE", "PRO"];
const STATUSES: StoreStatus[] = ["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED"];

export function StoreControls({
  store,
}: {
  store: {
    id: string;
    name: string;
    status: StoreStatus;
    plan: PlanTier;
    ownerEmail: string | null;
  };
}) {
  const router = useRouter();
  const t = useTranslations("Platform.store");
  const tPlatform = useTranslations("Platform");
  const tErrors = useTranslations("Errors");
  const [opened, { open, close }] = useDisclosure(false);

  const [name, setName] = useState(store.name);
  const [plan, setPlan] = useState<PlanTier>(store.plan);
  const [status, setStatus] = useState<StoreStatus>(store.status);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  const run = async (
    key: string,
    action: () => Promise<PlatformActionResult>,
    successMessage: string,
    after?: () => void
  ) => {
    setPending(key);
    const result = await action();
    setPending(null);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("savedTitle"),
        message: successMessage,
      });
      after?.();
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
    <Stack gap="lg">
      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Title order={2} size="h4">
            {t("renameTitle")}
          </Title>
          <Group align="flex-end" gap="sm" wrap="wrap">
            <TextInput
              label={t("renameLabel")}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              style={{ flex: 1, minWidth: 220 }}
            />
            <Button
              onClick={() =>
                run(
                  "rename",
                  () => renameStore(store.id, name),
                  t("renamedMessage")
                )
              }
              loading={pending === "rename"}
              disabled={!name.trim() || name.trim() === store.name}
            >
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </Paper>

      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Title order={2} size="h4">
            {t("planTitle")}
          </Title>
          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label={t("plan")}
              data={PLANS.map((value) => ({
                value,
                label: tPlatform(`plan.${value}`),
              }))}
              value={plan}
              onChange={(value) => setPlan((value as PlanTier) ?? "FREE")}
              allowDeselect={false}
              style={{ minWidth: 180 }}
            />
            <Button
              onClick={() =>
                run(
                  "plan",
                  () => setStorePlan(store.id, plan),
                  t("planUpdatedMessage")
                )
              }
              loading={pending === "plan"}
              disabled={plan === store.plan}
            >
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </Paper>

      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Title order={2} size="h4">
            {t("statusTitle")}
          </Title>
          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label={t("status")}
              data={STATUSES.map((value) => ({
                value,
                label: tPlatform(`status.${value}`),
              }))}
              value={status}
              onChange={(value) =>
                setStatus((value as StoreStatus) ?? "TRIAL")
              }
              allowDeselect={false}
              style={{ minWidth: 180 }}
            />
            <Button
              onClick={() =>
                run(
                  "status",
                  () => setStoreStatus(store.id, status),
                  t("statusUpdatedMessage")
                )
              }
              loading={pending === "status"}
              disabled={status === store.status}
            >
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </Paper>

      {store.ownerEmail ? (
        <Paper withBorder p="lg" radius="md">
          <Stack gap="md">
            <Title order={2} size="h4">
              {t("resetPasswordTitle")}
            </Title>
            <Text size="sm" c="dimmed">
              {t("resetPasswordDescription")}
            </Text>
            <Group align="flex-end" gap="sm" wrap="wrap">
              <PasswordInput
                label={t("resetPasswordLabel")}
                value={password}
                onChange={(event) => setPassword(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 220 }}
              />
              <Button
                onClick={() =>
                  run(
                    "password",
                    async () => {
                      const result = await resetOwnerPassword(
                        store.id,
                        password
                      );
                      if (result.ok) {
                        setPassword("");
                      }
                      return result;
                    },
                    t("passwordResetMessage")
                  )
                }
                loading={pending === "password"}
                disabled={password.length < 8}
              >
                {t("resetPasswordButton")}
              </Button>
            </Group>
          </Stack>
        </Paper>
      ) : null}

      <Divider />

      <Paper withBorder p="lg" radius="md">
        <Stack gap="sm">
          <Title order={2} size="h4">
            {t("dangerTitle")}
          </Title>
          <Text size="sm" c="dimmed">
            {t("deleteDescription")}
          </Text>
          <Button
            color="red"
            variant="light"
            leftSection={<IconTrash size={16} />}
            onClick={open}
            w="fit-content"
          >
            {t("deleteButton")}
          </Button>
        </Stack>
      </Paper>

      <Modal
        opened={opened}
        onClose={close}
        title={t("deleteConfirmTitle")}
        centered
        size="sm"
      >
        <Text size="sm">
          {t.rich("deleteConfirm", {
            name: store.name,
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
          <Button
            color="red"
            loading={pending === "delete"}
            onClick={() =>
              run(
                "delete",
                () => deleteStore(store.id),
                t("deletedMessage", { name: store.name }),
                () => router.push("/platform/stores")
              )
            }
          >
            {t("deleteButton")}
          </Button>
        </Group>
      </Modal>
    </Stack>
  );
}

"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  Alert,
  Button,
  CopyButton,
  Group,
  Modal,
  PasswordInput,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconCopy,
  IconLock,
  IconRefresh,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";

export type PasswordResetResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const PASSWORD_CHARS =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

function generatePassword(): string {
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => PASSWORD_CHARS[byte % PASSWORD_CHARS.length])
    .join("");
}

/**
 * Shared "reset password" button + modal. Used by store admins on a user and
 * by platform operators on a store's user roster. The parent supplies the
 * server action so authorization stays in the data layer.
 */
export function PasswordResetControl({
  email,
  onReset,
  size = "sm",
  fullWidth = false,
  ariaLabel,
}: {
  email: string;
  onReset: (password: string) => Promise<PasswordResetResult>;
  size?: "xs" | "sm";
  fullWidth?: boolean;
  ariaLabel?: string;
}) {
  const t = useTranslations("ResetPassword");
  const tErrors = useTranslations("Errors");
  const router = useRouter();

  const [opened, modal] = useDisclosure(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  const open = () => {
    setPassword("");
    setError(null);
    setDone(false);
    modal.open();
  };

  const close = () => {
    if (pending) {
      return;
    }
    modal.close();
    setPassword("");
    setError(null);
    setDone(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    const result = await onReset(password);
    setPending(false);

    if (!result.ok) {
      const key = result.fieldErrors?.password ?? result.error;
      setError(tErrors(key));
      return;
    }

    setDone(true);
    notifications.show({
      color: "green",
      title: t("successTitle"),
      message: t("successMessage", { email }),
    });
    router.refresh();
  };

  return (
    <>
      <Button
        variant="default"
        size={size}
        radius="md"
        fullWidth={fullWidth}
        leftSection={<IconLock size={size === "xs" ? 14 : 16} />}
        onClick={open}
        aria-label={ariaLabel}
      >
        {t("button")}
      </Button>

      <Modal
        opened={opened}
        onClose={close}
        title={t("modalTitle")}
        centered
        size="md"
      >
        {done ? (
          <Stack gap="md">
            <Alert
              color="green"
              variant="light"
              icon={<IconCheck size={16} />}
              title={t("doneTitle")}
              role="status"
              aria-live="polite"
            >
              {t("doneBody")}
            </Alert>
            <Group justify="space-between" gap="sm" wrap="nowrap">
              <Text size="sm" ff="monospace" style={{ wordBreak: "break-all" }}>
                {password}
              </Text>
              <CopyButton value={password} timeout={2000}>
                {({ copied, copy }) => (
                  <Button
                    variant="default"
                    size="compact-sm"
                    leftSection={
                      copied ? <IconCheck size={14} /> : <IconCopy size={14} />
                    }
                    onClick={copy}
                  >
                    {copied ? t("copied") : t("copy")}
                  </Button>
                )}
              </CopyButton>
            </Group>
            <Group justify="flex-end">
              <Button onClick={close}>{t("done")}</Button>
            </Group>
          </Stack>
        ) : (
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <div>
                <Text size="sm" c="dimmed">
                  {t("help")}
                </Text>
                <Text size="sm" mt={6}>
                  <Text component="span" fw={600} inherit>
                    {t("account")}:
                  </Text>{" "}
                  {email}
                </Text>
              </div>

              <Group align="flex-end" gap="xs" wrap="nowrap">
                <PasswordInput
                  label={t("newPassword")}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.currentTarget.value);
                    setError(null);
                  }}
                  error={error ?? undefined}
                  autoComplete="new-password"
                  name="new-user-password"
                  style={{ flex: 1 }}
                />
                <Button
                  type="button"
                  variant="default"
                  leftSection={<IconRefresh size={16} />}
                  onClick={() => {
                    setPassword(generatePassword());
                    setError(null);
                  }}
                >
                  {t("generate")}
                </Button>
              </Group>

              <Group justify="flex-end">
                <Button
                  type="button"
                  variant="default"
                  onClick={close}
                  disabled={pending}
                >
                  {t("cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={pending}
                  disabled={password.length < 8 || password.length > 72}
                >
                  {t("submit")}
                </Button>
              </Group>
            </Stack>
          </form>
        )}
      </Modal>
    </>
  );
}

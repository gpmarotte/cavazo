"use client";

import { useActionState } from "react";
import {
  Alert,
  Button,
  PasswordInput,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { completeSignup, type VerifyState } from "@/lib/signup-actions";

const initialState: VerifyState = {};

type VerifyFormProps = {
  token: string;
  email: string;
  name: string;
};

export function VerifyForm({ token, email, name }: VerifyFormProps) {
  const [state, formAction, pending] = useActionState(
    completeSignup,
    initialState
  );
  const t = useTranslations("Signup");
  const tErrors = useTranslations("Errors");

  return (
    <form action={formAction}>
      <Stack gap="md">
        {state?.error ? (
          <Alert
            color="red"
            variant="light"
            icon={<IconAlertCircle size={16} />}
            title={t("failedTitle")}
          >
            {tErrors(state.error)}
          </Alert>
        ) : null}

        <input type="hidden" name="token" value={token} />

        <Text size="sm" c="dimmed">
          {t("verifyAccountFor", { name, email })}
        </Text>

        <PasswordInput
          label={t("password")}
          name="password"
          placeholder={t("passwordPlaceholder")}
          description={t("passwordHint")}
          autoComplete="new-password"
          required
          withAsterisk
        />

        <PasswordInput
          label={t("confirmPassword")}
          name="confirmPassword"
          placeholder={t("confirmPasswordPlaceholder")}
          autoComplete="new-password"
          required
          withAsterisk
        />

        <Button type="submit" loading={pending} fullWidth mt="sm">
          {t("createAccount")}
        </Button>
      </Stack>
    </form>
  );
}

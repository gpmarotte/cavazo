"use client";

import { useActionState } from "react";
import {
  Alert,
  Anchor,
  Button,
  Container,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { login, type LoginState } from "@/lib/actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const t = useTranslations("Login");
  const tErrors = useTranslations("Errors");

  return (
    <Container size={420} py={80}>
      <Paper withBorder p="xl" radius="md">
        <Stack gap="lg">
          <div>
            <Title order={2}>{t("title")}</Title>
            <Text c="dimmed" size="sm" mt={4}>
              {t("subtitle")}
            </Text>
          </div>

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

              <TextInput
                label={t("email")}
                name="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                autoComplete="email"
                required
                withAsterisk
              />

              <PasswordInput
                label={t("password")}
                name="password"
                placeholder={t("passwordPlaceholder")}
                autoComplete="current-password"
                required
                withAsterisk
              />

              <Button type="submit" loading={pending} fullWidth mt="sm">
                {t("submit")}
              </Button>
            </Stack>
          </form>

          <Text size="sm" c="dimmed" ta="center">
            {t("noAccount")}{" "}
            <Anchor component={Link} href="/signup" size="sm">
              {t("signUp")}
            </Anchor>
          </Text>
        </Stack>
      </Paper>
    </Container>
  );
}

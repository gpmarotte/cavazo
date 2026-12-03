"use client";

import { useActionState } from "react";
import {
  Alert,
  Anchor,
  Button,
  Container,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertCircle, IconMailCheck } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { signup, type SignupState } from "@/lib/signup-actions";

const initialState: SignupState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);
  const locale = useLocale();
  const t = useTranslations("Signup");
  const tErrors = useTranslations("Errors");

  if (state.success) {
    return (
      <Container size={420} py={80}>
        <Paper withBorder p="xl" radius="md">
          <Stack gap="md" align="center">
            <IconMailCheck size={40} color="var(--mantine-color-wine-6)" />
            <Title order={2} ta="center">
              {t("successTitle")}
            </Title>
            <Text c="dimmed" ta="center">
              {t("successMessage")}
            </Text>
            <Anchor component={Link} href="/login" size="sm">
              {t("backToLogin")}
            </Anchor>
          </Stack>
        </Paper>
      </Container>
    );
  }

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

              <input type="hidden" name="locale" value={locale} />

              <TextInput
                label={t("name")}
                name="name"
                placeholder={t("namePlaceholder")}
                autoComplete="name"
                maxLength={100}
                required
                withAsterisk
              />

              <TextInput
                label={t("email")}
                name="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                description={t("emailDescription")}
                autoComplete="email"
                required
                withAsterisk
              />

              <Button type="submit" loading={pending} fullWidth mt="sm">
                {t("submit")}
              </Button>
            </Stack>
          </form>

          <Text size="sm" c="dimmed" ta="center">
            {t("haveAccount")}{" "}
            <Anchor component={Link} href="/login" size="sm">
              {t("signIn")}
            </Anchor>
          </Text>
        </Stack>
      </Paper>
    </Container>
  );
}

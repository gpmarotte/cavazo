import {
  Alert,
  Button,
  Container,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { findVerificationToken } from "@/lib/verification";

import { VerifyForm } from "./verify-form";

export async function VerifyContent({
  searchParams,
}: Pick<PageProps<"/[locale]/signup/verify">, "searchParams">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : undefined;
  const pending = value ? await findVerificationToken(value) : null;
  const t = await getTranslations("Signup");
  const locale = await getLocale();

  if (!pending) {
    return (
      <Container size={420} py={80}>
        <Paper withBorder p="xl" radius="md">
          <Stack gap="md">
            <Alert
              color="red"
              variant="light"
              icon={<IconAlertCircle size={16} />}
              title={t("invalidTitle")}
            >
              {t("invalidMessage")}
            </Alert>
            <Button component="a" href={`/${locale}/signup`} fullWidth>
              {t("startOver")}
            </Button>
            <Text size="sm" c="dimmed" ta="center">
              {t("alreadyVerified")}{" "}
              <Text component="a" href={`/${locale}/login`} span c="wine" fw={500}>
                {t("signIn")}
              </Text>
            </Text>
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
            <Title order={2}>{t("verifyTitle")}</Title>
            <Text c="dimmed" size="sm" mt={4}>
              {t("verifySubtitle", { email: pending.email })}
            </Text>
          </div>

          <VerifyForm token={value ?? ""} email={pending.email} name={pending.name} />
        </Stack>
      </Paper>
    </Container>
  );
}

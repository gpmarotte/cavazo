import { Button, Container, Stack, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

/**
 * Rendered by `notFound()` anywhere under `[locale]`, so missing records keep
 * the locale layout (header, theme, messages) instead of falling back to
 * Next's built-in document.
 */
export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations("NotFound");

  return (
    <Container size="sm" py={80}>
      <Stack gap="md" align="flex-start">
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">{t("text")}</Text>
        <Button
          component="a"
          href={`/${locale}`}
          variant="light"
          color="wine"
          radius="md"
        >
          {t("backHome")}
        </Button>
      </Stack>
    </Container>
  );
}

"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  ColorInput,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { updateStoreSettings } from "@/lib/branding-actions";

import { StoreAssetUpload } from "./StoreAssetUpload";
import adminClasses from "./admin.module.css";

export type BrandingFormValues = {
  brandName: string;
  primaryColor: string;
  logoUrl: string;
  faviconUrl: string;
  heroImageUrl: string;
  textStartEn: string;
  textHighlightEn: string;
  textSubtitleEn: string;
  textStartEs: string;
  textHighlightEs: string;
  textSubtitleEs: string;
};

export function BrandingForm({
  initialValues,
}: {
  initialValues: BrandingFormValues;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Branding");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<BrandingFormValues>({
    mode: "controlled",
    initialValues,
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const result = await updateStoreSettings({
      brandName: values.brandName,
      primaryColor: values.primaryColor,
      secondaryColor: "",
      logoUrl: values.logoUrl,
      faviconUrl: values.faviconUrl,
      heroImageUrl: values.heroImageUrl,
      textOverrides: {
        en: {
          Home: {
            titleStart: values.textStartEn,
            titleHighlight: values.textHighlightEn,
            subtitle: values.textSubtitleEn,
          },
        },
        es: {
          Home: {
            titleStart: values.textStartEs,
            titleHighlight: values.textHighlightEs,
            subtitle: values.textSubtitleEs,
          },
        },
      },
    });

    if (!result.ok) {
      if (result.fieldErrors) {
        form.setErrors(
          Object.fromEntries(
            Object.entries(result.fieldErrors).map(([field, key]) => [
              field,
              tErrors(key),
            ])
          )
        );
      }
      setFormError(tErrors(result.error));
      return;
    }

    notifications.show({
      color: "green",
      title: t("savedTitle"),
      message: t("savedMessage"),
    });
    router.refresh();
  });

  return (
    <Paper withBorder p="xl" radius="md">
      <form onSubmit={handleSubmit} className={adminClasses.form} noValidate>
        <Stack gap="lg">
          {formError ? (
            <Alert
              color="red"
              variant="light"
              icon={<IconAlertCircle size={16} />}
              title={t("saveFailedTitle")}
            >
              {formError}
            </Alert>
          ) : null}

          <div>
            <Title order={2} size="h4">
              {t("sectionBrand")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionBrandDescription")}
            </Text>
          </div>

          <TextInput
            label={t("brandName")}
            placeholder={t("brandNamePlaceholder")}
            description={t("brandNameDescription")}
            maxLength={100}
            key={form.key("brandName")}
            {...form.getInputProps("brandName")}
          />

          <ColorInput
            label={t("primaryColor")}
            description={t("primaryColorDescription")}
            format="hex"
            key={form.key("primaryColor")}
            {...form.getInputProps("primaryColor")}
          />

          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            <StoreAssetUpload
              kind="logo"
              label={t("logo")}
              help={t("logoHelp")}
              value={form.values.logoUrl}
              onChange={(url) => form.setFieldValue("logoUrl", url)}
            />
            <StoreAssetUpload
              kind="favicon"
              label={t("favicon")}
              help={t("faviconHelp")}
              value={form.values.faviconUrl}
              onChange={(url) => form.setFieldValue("faviconUrl", url)}
              previewHeight={48}
            />
            <StoreAssetUpload
              kind="hero"
              label={t("hero")}
              help={t("heroHelp")}
              value={form.values.heroImageUrl}
              onChange={(url) => form.setFieldValue("heroImageUrl", url)}
              previewHeight={90}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionText")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionTextDescription")}
            </Text>
          </div>

          <div>
            <Text fw={600} mb="xs">
              {t("languageEn")}
            </Text>
            <Stack gap="sm">
              <TextInput
                label={t("heroTitleStart")}
                key={form.key("textStartEn")}
                {...form.getInputProps("textStartEn")}
              />
              <TextInput
                label={t("heroTitleHighlight")}
                key={form.key("textHighlightEn")}
                {...form.getInputProps("textHighlightEn")}
              />
              <TextInput
                label={t("heroSubtitle")}
                key={form.key("textSubtitleEn")}
                {...form.getInputProps("textSubtitleEn")}
              />
            </Stack>
          </div>

          <div>
            <Text fw={600} mb="xs">
              {t("languageEs")}
            </Text>
            <Stack gap="sm">
              <TextInput
                label={t("heroTitleStart")}
                key={form.key("textStartEs")}
                {...form.getInputProps("textStartEs")}
              />
              <TextInput
                label={t("heroTitleHighlight")}
                key={form.key("textHighlightEs")}
                {...form.getInputProps("textHighlightEs")}
              />
              <TextInput
                label={t("heroSubtitle")}
                key={form.key("textSubtitleEs")}
                {...form.getInputProps("textSubtitleEs")}
              />
            </Stack>
          </div>

          <Group justify="flex-end" mt="sm">
            <Button
              component="a"
              href={`/${locale}/admin`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

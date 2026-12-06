"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import {
  IconAlertCircle,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconMail,
} from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { updateStoreSettings } from "@/lib/branding-actions";
import {
  STORE_FONT_KEYS,
  STORE_FONT_LABELS,
  SYSTEM_FONT,
} from "@/theme/store-fonts";

import { ColorSwatchPicker } from "./ColorSwatchPicker";
import { StoreAssetUpload } from "./StoreAssetUpload";
import adminClasses from "./admin.module.css";

export type BrandingFormValues = {
  brandName: string;
  primaryColor: string;
  fontFamily: string;
  currency: string;
  logoUrl: string;
  faviconUrl: string;
  heroImageUrl: string;
  contactEmail: string;
  whatsappUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  textStartEn: string;
  textHighlightEn: string;
  textSubtitleEn: string;
  textStartEs: string;
  textHighlightEs: string;
  textSubtitleEs: string;
};

export function BrandingForm({
  initialValues,
  currencyOptions,
}: {
  initialValues: BrandingFormValues;
  currencyOptions: { value: string; label: string }[];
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
      fontFamily: values.fontFamily,
      currency: values.currency,
      logoUrl: values.logoUrl,
      faviconUrl: values.faviconUrl,
      heroImageUrl: values.heroImageUrl,
      contactEmail: values.contactEmail,
      whatsappUrl: values.whatsappUrl,
      instagramUrl: values.instagramUrl,
      facebookUrl: values.facebookUrl,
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
              {t("sectionContact")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionContactDescription")}
            </Text>
          </div>

          <TextInput
            label={t("contactEmail")}
            placeholder={t("contactEmailPlaceholder")}
            leftSection={<IconMail size={16} />}
            maw={420}
            key={form.key("contactEmail")}
            {...form.getInputProps("contactEmail")}
          />

          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            <TextInput
              label={t("whatsapp")}
              placeholder={t("whatsappPlaceholder")}
              leftSection={<IconBrandWhatsapp size={16} />}
              key={form.key("whatsappUrl")}
              {...form.getInputProps("whatsappUrl")}
            />
            <TextInput
              label={t("instagram")}
              placeholder={t("instagramPlaceholder")}
              leftSection={<IconBrandInstagram size={16} />}
              key={form.key("instagramUrl")}
              {...form.getInputProps("instagramUrl")}
            />
            <TextInput
              label={t("facebook")}
              placeholder={t("facebookPlaceholder")}
              leftSection={<IconBrandFacebook size={16} />}
              key={form.key("facebookUrl")}
              {...form.getInputProps("facebookUrl")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionTheme")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionThemeDescription")}
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl" verticalSpacing="lg">
            <div>
              <Text fw={600} mb="xs">
                {t("primaryColor")}
              </Text>
              <ColorSwatchPicker
                value={form.values.primaryColor}
                onChange={(color) => form.setFieldValue("primaryColor", color)}
                customLabel={t("customColor")}
              />
              <Text className={adminClasses.muted} size="xs" mt="xs">
                {t("primaryColorDescription")}
              </Text>
            </div>

            <Select
              label={t("font")}
              description={t("fontDescription")}
              allowDeselect={false}
              data={[
                { value: SYSTEM_FONT, label: t("fontSystem") },
                ...STORE_FONT_KEYS.map((key) => ({
                  value: key,
                  label: STORE_FONT_LABELS[key],
                })),
              ]}
              key={form.key("fontFamily")}
              {...form.getInputProps("fontFamily")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionRegional")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionRegionalDescription")}
            </Text>
          </div>

          <Select
            label={t("currency")}
            description={t("currencyDescription")}
            searchable
            allowDeselect={false}
            nothingFoundMessage={t("noCurrencyResults")}
            data={currencyOptions}
            maw={420}
            key={form.key("currency")}
            {...form.getInputProps("currency")}
          />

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

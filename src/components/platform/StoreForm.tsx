"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconAlertCircle } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import type { PlanTier } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import { createStore, type CreateStoreInput } from "@/lib/platform-actions";

import adminClasses from "@/components/admin/admin.module.css";

const PLANS: PlanTier[] = ["FREE", "PRO"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function StoreForm() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Platform.newStore");
  const tPlatform = useTranslations("Platform");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateStoreInput>({
    mode: "uncontrolled",
    initialValues: {
      name: "",
      slug: "",
      ownerName: "",
      ownerEmail: "",
      ownerPassword: "",
      plan: "FREE",
    },
    validate: {
      name: (value) => (value.trim() ? null : t("validation.nameRequired")),
      slug: (value) => {
        const slug = value.trim().toLowerCase();
        if (!slug) {
          return t("validation.slugRequired");
        }
        return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug) && slug.length >= 2
          ? null
          : t("validation.slugInvalid");
      },
      ownerName: (value) =>
        value.trim() ? null : t("validation.ownerNameRequired"),
      ownerEmail: (value) => {
        const email = value.trim();
        if (!email) {
          return t("validation.emailRequired");
        }
        return EMAIL_PATTERN.test(email)
          ? null
          : t("validation.emailInvalid");
      },
      ownerPassword: (value) =>
        value.length >= 8 ? null : t("validation.passwordTooShort"),
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const result = await createStore({
      ...values,
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      ownerName: values.ownerName.trim(),
      ownerEmail: values.ownerEmail.trim().toLowerCase(),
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

    router.push(`/platform/stores/${result.storeId}`);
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
              title={t("failedTitle")}
            >
              {formError}
            </Alert>
          ) : null}

          <div>
            <Title order={2} size="h4">
              {t("sectionStore")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionStoreDescription")}
            </Text>
          </div>

          <TextInput
            label={t("name")}
            placeholder={t("namePlaceholder")}
            withAsterisk
            key={form.key("name")}
            {...form.getInputProps("name")}
          />
          <TextInput
            label={t("slug")}
            placeholder="acme"
            description={t("slugDescription")}
            withAsterisk
            key={form.key("slug")}
            {...form.getInputProps("slug")}
          />
          <Select
            label={t("plan")}
            data={PLANS.map((plan) => ({
              value: plan,
              label: tPlatform(`plan.${plan}`),
            }))}
            allowDeselect={false}
            key={form.key("plan")}
            {...form.getInputProps("plan")}
          />

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionOwner")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionOwnerDescription")}
            </Text>
          </div>

          <TextInput
            label={t("ownerName")}
            withAsterisk
            key={form.key("ownerName")}
            {...form.getInputProps("ownerName")}
          />
          <TextInput
            label={t("ownerEmail")}
            type="email"
            withAsterisk
            key={form.key("ownerEmail")}
            {...form.getInputProps("ownerEmail")}
          />
          <TextInput
            label={t("ownerPassword")}
            description={t("ownerPasswordDescription")}
            type="password"
            withAsterisk
            key={form.key("ownerPassword")}
            {...form.getInputProps("ownerPassword")}
          />

          <Group justify="flex-end" mt="sm">
            <Button
              component="a"
              href={`/${locale}/platform/stores`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {t("create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

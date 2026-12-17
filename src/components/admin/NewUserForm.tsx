"use client";

import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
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
import { createUser, type NewUserInput } from "@/lib/user-actions";
import {
  EMPTY_USER_PROFILE_FIELDS,
  validateUserProfileField,
  type UserProfileFields,
} from "@/lib/user-profile";

import adminClasses from "./admin.module.css";
import { UserProfileFieldsSection } from "./UserProfileFieldsSection";

const MAX_NAME_LENGTH = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Admin-only form that creates a passwordless customer account. The invitee
 * activates it — and chooses a password — from the verification email, which
 * the admin sends from the user detail page.
 */
export function NewUserForm() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("NewUser");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);
  const validateProfile =
    (field: keyof UserProfileFields) => (value: string) => {
      const error = validateUserProfileField(field, value);
      return error ? tErrors(error) : null;
    };

  const form = useForm<NewUserInput>({
    mode: "uncontrolled",
    initialValues: { name: "", email: "", ...EMPTY_USER_PROFILE_FIELDS },
    validate: {
      name: (value) =>
        value.trim().length > MAX_NAME_LENGTH
          ? t("validation.nameTooLong")
          : null,
      email: (value) => {
        const email = value.trim();
        if (!email) {
          return t("validation.emailRequired");
        }
        return EMAIL_PATTERN.test(email) && email.length <= 254
          ? null
          : t("validation.emailInvalid");
      },
      phone: validateProfile("phone"),
      whatsappUrl: validateProfile("whatsappUrl"),
      website: validateProfile("website"),
      taxId: validateProfile("taxId"),
      address: validateProfile("address"),
      country: validateProfile("country"),
      paymentTerms: validateProfile("paymentTerms"),
      notes: validateProfile("notes"),
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const result = await createUser({
      ...values,
      name: values.name.trim(),
      email: values.email.trim(),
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
      title: t("createdTitle"),
      message: t("createdMessage", { email: values.email.trim() }),
    });

    router.push(`/admin/users/${result.userId}`);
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
              {t("sectionDetails")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionDetailsDescription")}
            </Text>
          </div>

          <TextInput
            label={t("name")}
            placeholder={t("namePlaceholder")}
            description={t("nameDescription")}
            maxLength={MAX_NAME_LENGTH}
            key={form.key("name")}
            {...form.getInputProps("name")}
          />
          <TextInput
            label={t("email")}
            placeholder={t("emailPlaceholder")}
            description={t("emailDescription")}
            type="email"
            withAsterisk
            key={form.key("email")}
            {...form.getInputProps("email")}
          />

          <UserProfileFieldsSection form={form} />

          <div>
            <Text size="sm" fw={500} mb={4}>
              {t("role")}
            </Text>
            <Group gap="xs">
              <Badge color="wine" variant="light" tt="none">
                {t("roleCustomer")}
              </Badge>
              <Text size="sm" className={adminClasses.muted}>
                {t("roleHint")}
              </Text>
            </Group>
          </div>

          <Group justify="flex-end" mt="sm">
            <Button
              component="a"
              href={`/${locale}/admin/users`}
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

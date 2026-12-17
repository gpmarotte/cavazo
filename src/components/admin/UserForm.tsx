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
  Switch,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { isNotEmpty, useForm } from "@mantine/form";
import { IconAlertCircle } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import type { Role } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import { updateUser, type UserInput } from "@/lib/user-actions";
import {
  validateUserProfileField,
  type UserProfileFields,
} from "@/lib/user-profile";

import adminClasses from "./admin.module.css";
import { UserProfileFieldsSection } from "./UserProfileFieldsSection";

const ROLES: Role[] = ["CUSTOMER", "STORE_ADMIN"];
const MAX_NAME_LENGTH = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UserForm({
  userId,
  initialValues,
  isSelf,
  hasPassword,
}: {
  userId: string;
  initialValues: UserInput;
  isSelf: boolean;
  hasPassword: boolean;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("UserForm");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);
  const validateProfile =
    (field: keyof UserProfileFields) => (value: string) => {
      const error = validateUserProfileField(field, value);
      return error ? tErrors(error) : null;
    };

  const form = useForm<UserInput>({
    mode: "uncontrolled",
    initialValues,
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
      role: isNotEmpty(t("validation.roleRequired")),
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

    const result = await updateUser(userId, {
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

    router.push("/admin/users");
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

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionAccess")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionAccessDescription")}
            </Text>
          </div>

          <Select
            label={t("role")}
            description={isSelf ? t("selfRoleNotice") : t("roleDescription")}
            data={ROLES.map((role) => ({
              value: role,
              label: t(role === "STORE_ADMIN" ? "roleAdmin" : "roleCustomer"),
            }))}
            allowDeselect={false}
            disabled={isSelf}
            key={form.key("role")}
            {...form.getInputProps("role")}
          />
          <Switch
            label={t("verified")}
            description={
              hasPassword ? t("verifiedDescription") : t("verifiedNoPassword")
            }
            disabled={!hasPassword}
            key={form.key("emailVerified")}
            {...form.getInputProps("emailVerified", { type: "checkbox" })}
          />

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
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

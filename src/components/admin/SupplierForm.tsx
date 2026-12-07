"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  createSupplier,
  updateSupplier,
  type SupplierInput,
} from "@/lib/supplier-actions";

import adminClasses from "./admin.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isHttpUrl(value: string): boolean {
  const raw = value.trim();
  if (!raw) {
    return true;
  }
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

/**
 * Create/edit form for a store supplier. The server re-validates everything;
 * these rules only give immediate feedback.
 */
export function SupplierForm({
  initialValues,
  supplierId,
}: {
  initialValues: SupplierInput;
  supplierId?: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("SupplierForm");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SupplierInput>({
    mode: "uncontrolled",
    initialValues,
    validate: {
      name: (value) => {
        const name = value.trim();
        if (!name) {
          return t("validation.nameRequired");
        }
        return name.length > 100 ? t("validation.nameTooLong") : null;
      },
      contactName: (value) =>
        value.trim().length > 100 ? t("validation.textTooLong") : null,
      email: (value) => {
        const email = value.trim();
        if (!email) {
          return null;
        }
        return EMAIL_PATTERN.test(email) && email.length <= 254
          ? null
          : t("validation.emailInvalid");
      },
      phone: (value) =>
        value.trim().length > 50 ? t("validation.textTooLong") : null,
      whatsappUrl: (value) =>
        isHttpUrl(value) ? null : t("validation.urlInvalid"),
      website: (value) => (isHttpUrl(value) ? null : t("validation.urlInvalid")),
      taxId: (value) =>
        value.trim().length > 50 ? t("validation.textTooLong") : null,
      address: (value) =>
        value.trim().length > 200 ? t("validation.textTooLong") : null,
      country: (value) =>
        value.trim().length > 100 ? t("validation.textTooLong") : null,
      paymentTerms: (value) =>
        value.trim().length > 200 ? t("validation.textTooLong") : null,
      notes: (value) =>
        value.trim().length > 2000 ? t("validation.textTooLong") : null,
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const result = supplierId
      ? await updateSupplier(supplierId, values)
      : await createSupplier(values);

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
    router.push("/admin/suppliers");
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
            maxLength={100}
            withAsterisk
            key={form.key("name")}
            {...form.getInputProps("name")}
          />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={t("contactName")}
              placeholder={t("contactNamePlaceholder")}
              key={form.key("contactName")}
              {...form.getInputProps("contactName")}
            />
            <TextInput
              label={t("email")}
              placeholder={t("emailPlaceholder")}
              type="email"
              key={form.key("email")}
              {...form.getInputProps("email")}
            />
            <TextInput
              label={t("phone")}
              placeholder={t("phonePlaceholder")}
              key={form.key("phone")}
              {...form.getInputProps("phone")}
            />
            <TextInput
              label={t("whatsapp")}
              placeholder={t("whatsappPlaceholder")}
              key={form.key("whatsappUrl")}
              {...form.getInputProps("whatsappUrl")}
            />
            <TextInput
              label={t("website")}
              placeholder={t("websitePlaceholder")}
              key={form.key("website")}
              {...form.getInputProps("website")}
            />
          </SimpleGrid>

          <Switch
            label={t("isActive")}
            description={t("isActiveDescription")}
            key={form.key("isActive")}
            {...form.getInputProps("isActive", { type: "checkbox" })}
          />

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionBusiness")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionBusinessDescription")}
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={t("taxId")}
              placeholder={t("taxIdPlaceholder")}
              key={form.key("taxId")}
              {...form.getInputProps("taxId")}
            />
            <TextInput
              label={t("country")}
              placeholder={t("countryPlaceholder")}
              key={form.key("country")}
              {...form.getInputProps("country")}
            />
          </SimpleGrid>

          <Textarea
            label={t("address")}
            placeholder={t("addressPlaceholder")}
            autosize
            minRows={2}
            key={form.key("address")}
            {...form.getInputProps("address")}
          />

          <TextInput
            label={t("paymentTerms")}
            placeholder={t("paymentTermsPlaceholder")}
            description={t("paymentTermsDescription")}
            key={form.key("paymentTerms")}
            {...form.getInputProps("paymentTerms")}
          />

          <Textarea
            label={t("notes")}
            placeholder={t("notesPlaceholder")}
            autosize
            minRows={3}
            key={form.key("notes")}
            {...form.getInputProps("notes")}
          />

          <Group justify="flex-end" mt="md">
            <Button
              component="a"
              href={`/${locale}/admin/suppliers`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {supplierId ? t("save") : t("create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

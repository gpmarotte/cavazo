"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { isNotEmpty, useForm } from "@mantine/form";
import { IconAlertCircle } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  createCategory,
  updateCategory,
  type CategoryInput,
} from "@/lib/category-actions";
import type { CategorySelectOption } from "@/lib/categories";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type CategoryFormProps = {
  parentOptions: CategorySelectOption[];
  initialValues: CategoryInput;
  /** When set, the form edits this category instead of creating a new one. */
  categoryId?: string;
};

export function CategoryForm({
  parentOptions,
  initialValues,
  categoryId,
}: CategoryFormProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("CategoryForm");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm({
    mode: "uncontrolled",
    initialValues,
    validate: {
      name: isNotEmpty(t("validation.nameRequired")),
      slug: (value) => {
        if (!value.trim()) {
          return t("validation.slugRequired");
        }
        return SLUG_PATTERN.test(value.trim()) ? null : t("validation.slugFormat");
      },
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);
    const payload: CategoryInput = {
      ...values,
      name: values.name.trim(),
      slug: values.slug.trim(),
    };
    const result = categoryId
      ? await updateCategory(categoryId, payload)
      : await createCategory(payload);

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

    router.push("/admin/categories");
    router.refresh();
  });

  return (
    <Paper withBorder p="xl" radius="md">
      <form onSubmit={handleSubmit}>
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
            <Title order={4}>{t("sectionDetails")}</Title>
            <Text c="dimmed" size="sm">
              {t("sectionDetailsDescription")}
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={t("name")}
              placeholder={t("namePlaceholder")}
              withAsterisk
              key={form.key("name")}
              {...form.getInputProps("name")}
            />
            <TextInput
              label={t("slug")}
              placeholder={t("slugPlaceholder")}
              description={t("slugDescription")}
              withAsterisk
              key={form.key("slug")}
              {...form.getInputProps("slug")}
            />
          </SimpleGrid>

          <Select
            label={t("parent")}
            description={t("parentDescription")}
            placeholder={t("parentPlaceholder")}
            data={parentOptions.map((category) => ({
              value: category.value,
              label: category.label,
            }))}
            searchable
            clearable
            key={form.key("parentId")}
            {...form.getInputProps("parentId")}
          />

          <Group justify="flex-end" mt="md">
            <Button
              component="a"
              href={`/${locale}/admin/categories`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {categoryId ? t("save") : t("create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

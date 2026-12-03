"use client";

import { useState } from "react";
import {
  ActionIcon,
  Alert,
  Box,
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
import {
  type UseFormReturnType,
  isNotEmpty,
  useForm,
} from "@mantine/form";
import {
  IconAlertCircle,
  IconArrowDown,
  IconArrowUp,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import type { AttributeFieldType } from "@/lib/attributes";
import {
  createCategory,
  updateCategory,
  type CategoryInput,
} from "@/lib/category-actions";
import type { CategorySelectOption } from "@/lib/categories";

import adminClasses from "./admin.module.css";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_ATTRIBUTES = 30;

type AttributeFormValue = {
  name: string;
  type: AttributeFieldType;
  optionsText: string;
  placeholder: string;
};

type CategoryFormValues = {
  name: string;
  slug: string;
  parentId: string | null;
  attributes: AttributeFormValue[];
};

type CategoryFormProps = {
  parentOptions: CategorySelectOption[];
  initialValues: CategoryInput;
  /** When set, the form edits this category instead of creating a new one. */
  categoryId?: string;
};

function toFormValues(values: CategoryInput): CategoryFormValues {
  return {
    name: values.name,
    slug: values.slug,
    parentId: values.parentId,
    attributes: values.attributes.map((attribute) => ({
      name: attribute.name,
      type: attribute.type,
      optionsText: attribute.options.join(", "),
      placeholder: attribute.placeholder ?? "",
    })),
  };
}

function toCategoryInput(values: CategoryFormValues): CategoryInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    parentId: values.parentId,
    attributes: values.attributes.map((attribute, position) => ({
      name: attribute.name.trim().toLowerCase(),
      type: attribute.type,
      options:
        attribute.type === "SELECT"
          ? attribute.optionsText
              .split(",")
              .map((option) => option.trim())
              .filter(Boolean)
          : [],
      placeholder: attribute.placeholder.trim() || null,
      position,
    })),
  };
}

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

  const form = useForm<CategoryFormValues>({
    mode: "controlled",
    initialValues: toFormValues(initialValues),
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
    const result = categoryId
      ? await updateCategory(categoryId, toCategoryInput(values))
      : await createCategory(toCategoryInput(values));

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
      <form onSubmit={handleSubmit} className={adminClasses.form}>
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

          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="xl" verticalSpacing="xl">
            <Stack gap="md">
              <div>
                <Title order={2} size="h4">{t("sectionDetails")}</Title>
                <Text className={adminClasses.muted} size="sm">
                  {t("sectionDetailsDescription")}
                </Text>
              </div>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label={t("name")}
                  placeholder={t("namePlaceholder")}
                  withAsterisk
                  {...form.getInputProps("name")}
                />
                <TextInput
                  label={t("slug")}
                  placeholder={t("slugPlaceholder")}
                  description={t("slugDescription")}
                  withAsterisk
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
                {...form.getInputProps("parentId")}
              />
            </Stack>

            <Stack gap="md">
              <Group justify="space-between" align="flex-start">
                <div>
                  <Title order={2} size="h4">{t("sectionAttributes")}</Title>
                  <Text className={adminClasses.muted} size="sm">
                    {t("sectionAttributesDescription")}
                  </Text>
                  <Text className={adminClasses.muted} size="xs" mt={4}>
                    {t("attributeNameDescription")}
                  </Text>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  radius="md"
                  leftSection={<IconPlus size={16} />}
                  disabled={form.values.attributes.length >= MAX_ATTRIBUTES}
                  onClick={() =>
                    form.insertListItem("attributes", {
                      name: "",
                      type: "TEXT",
                      optionsText: "",
                      placeholder: "",
                    } satisfies AttributeFormValue)
                  }
                >
                  {t("addAttribute")}
                </Button>
              </Group>

              {form.values.attributes.length === 0 ? (
                <Text className={adminClasses.muted} size="sm">
                  {t("attributesEmpty")}
                </Text>
              ) : (
                <Stack gap="sm">
                  {form.values.attributes.map((attribute, index) => (
                    <AttributeRow
                      key={index}
                      form={form}
                      index={index}
                      canMoveUp={index > 0}
                      canMoveDown={index < form.values.attributes.length - 1}
                    />
                  ))}
                </Stack>
              )}
            </Stack>
          </SimpleGrid>

          <Divider />

          <Group justify="flex-end">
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

function AttributeRow({
  form,
  index,
  canMoveUp,
  canMoveDown,
}: {
  form: UseFormReturnType<CategoryFormValues>;
  index: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const t = useTranslations("CategoryForm");
  const type =
    (form.useWatchValue(`attributes.${index}.type`) as
      | AttributeFieldType
      | undefined) ?? "TEXT";

  return (
    <Box className={adminClasses.attributeRow}>
      <Group justify="space-between" align="center" mb="sm">
        <Text fw={600} size="sm">
          {t("attributeN", { n: index + 1 })}
        </Text>
        <Group gap={4}>
          <ActionIcon
            variant="subtle"
            aria-label={t("moveUp")}
            disabled={!canMoveUp}
            onClick={() =>
              form.reorderListItem("attributes", {
                from: index,
                to: index - 1,
              })
            }
          >
            <IconArrowUp size={16} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            aria-label={t("moveDown")}
            disabled={!canMoveDown}
            onClick={() =>
              form.reorderListItem("attributes", {
                from: index,
                to: index + 1,
              })
            }
          >
            <IconArrowDown size={16} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="red"
            aria-label={t("removeAttribute")}
            onClick={() => form.removeListItem("attributes", index)}
          >
            <IconTrash size={16} />
          </ActionIcon>
        </Group>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
        <TextInput
          label={t("attributeName")}
          placeholder={t("attributeNamePlaceholder")}
          withAsterisk
          {...form.getInputProps(`attributes.${index}.name`)}
        />
        <Select
          label={t("attributeType")}
          data={[
            { value: "TEXT", label: t("attributeTypeText") },
            { value: "SELECT", label: t("attributeTypeSelect") },
          ]}
          allowDeselect={false}
          {...form.getInputProps(`attributes.${index}.type`)}
        />
        {type === "SELECT" ? (
          <TextInput
            label={t("attributeOptions")}
            placeholder={t("attributeOptionsPlaceholder")}
            description={t("attributeOptionsDescription")}
            withAsterisk
            {...form.getInputProps(`attributes.${index}.optionsText`)}
          />
        ) : null}
        <TextInput
          hidden={true}
          label={t("attributePlaceholder")}
          placeholder={t("attributePlaceholderPlaceholder")}
          {...form.getInputProps(`attributes.${index}.placeholder`)}
        />
      </SimpleGrid>
    </Box>
  );
}

"use client";

import { useRouter } from "next/navigation";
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
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm({
    mode: "uncontrolled",
    initialValues,
    validate: {
      name: isNotEmpty("Name is required"),
      slug: (value) => {
        if (!value.trim()) {
          return "Slug is required";
        }
        return SLUG_PATTERN.test(value.trim())
          ? null
          : "Use lowercase letters, numbers, and single hyphens only";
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
        form.setErrors(result.fieldErrors);
      }
      setFormError(result.error);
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
              title="Could not save category"
            >
              {formError}
            </Alert>
          ) : null}

          <div>
            <Title order={4}>Category details</Title>
            <Text c="dimmed" size="sm">
              Set the catalog name, unique slug, and optional parent category.
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label="Name"
              placeholder="e.g. Red wines"
              withAsterisk
              key={form.key("name")}
              {...form.getInputProps("name")}
            />
            <TextInput
              label="Slug"
              placeholder="e.g. red-wines"
              description="Lowercase letters, numbers, and hyphens."
              withAsterisk
              key={form.key("slug")}
              {...form.getInputProps("slug")}
            />
          </SimpleGrid>

          <Select
            label="Parent category"
            description="Leave empty for a top-level category. Descendants are excluded to prevent cycles."
            placeholder="None (top-level category)"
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
              href="/admin/categories"
              variant="default"
              radius="md"
            >
              Cancel
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {categoryId ? "Save changes" : "Create category"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

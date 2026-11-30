"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { isInRange, isNotEmpty, useForm } from "@mantine/form";
import { IconAlertCircle } from "@tabler/icons-react";

import {
  createProduct,
  updateProduct,
  type ProductInput,
} from "@/lib/admin-actions";
import { getAttributeFields } from "@/lib/attributes";
import type { CategorySelectOption } from "@/lib/categories";

import { ImageUpload } from "./ImageUpload";

type ProductFormProps = {
  categoryOptions: CategorySelectOption[];
  initialValues: ProductInput;
  /** When set, the form edits this product instead of creating a new one. */
  productId?: string;
};

export function ProductForm({
  categoryOptions,
  initialValues,
  productId,
}: ProductFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm({
    mode: "uncontrolled",
    initialValues,
    validate: {
      name: isNotEmpty("Name is required"),
      categoryId: isNotEmpty("Category is required"),
      price: (value) => {
        if (!value.trim()) {
          return "Price is required";
        }
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? null : "Enter a valid price";
      },
      alcohol: (value) => {
        if (!value.trim()) {
          return null;
        }
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? null : "Enter a valid percentage";
      },
      stock: isInRange({ min: 0 }, "Stock must be 0 or more"),
    },
  });

  const categoryId = form.useWatchValue("categoryId");
  const imageUrl = form.useWatchValue("imageUrl");

  const categoryById = new Map(
    categoryOptions.map((category) => [category.value, category])
  );
  const parentBySlug = new Map<string, string | null>(
    categoryOptions.map((category) => [
      category.slug,
      category.parentId
        ? (categoryById.get(category.parentId)?.slug ?? null)
        : null,
    ])
  );

  const selectedCategory = categoryId ? categoryById.get(categoryId) : undefined;
  const attributeFields = selectedCategory
    ? getAttributeFields(selectedCategory.slug, parentBySlug)
    : [];

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const selected = values.categoryId
      ? categoryById.get(values.categoryId)
      : undefined;
    const fields = selected
      ? getAttributeFields(selected.slug, parentBySlug)
      : [];

    // Only persist attribute keys the selected category defines, and drop
    // empty values.
    const attributes: Record<string, string> = {};
    for (const field of fields) {
      const value = (values.attributes?.[field.name] ?? "").trim();
      if (value) {
        attributes[field.name] = value;
      }
    }

    const payload: ProductInput = { ...values, attributes };

    const result = productId
      ? await updateProduct(productId, payload)
      : await createProduct(payload);

    if (!result.ok) {
      if (result.fieldErrors) {
        form.setErrors(result.fieldErrors);
      }
      setFormError(result.error);
      return;
    }

    router.push("/admin/products");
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
              title="Could not save product"
            >
              {formError}
            </Alert>
          ) : null}

          <div>
            <Title order={4}>Product details</Title>
            <Text c="dimmed" size="sm">
              Core information shared across all categories.
            </Text>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label="Name"
              placeholder="e.g. Malbec Reserva"
              withAsterisk
              key={form.key("name")}
              {...form.getInputProps("name")}
            />
            <Select
              label="Category"
              placeholder="Select a category"
              data={categoryOptions.map((category) => ({
                value: category.value,
                label: category.label,
              }))}
              searchable
              withAsterisk
              key={form.key("categoryId")}
              {...form.getInputProps("categoryId")}
            />
            <TextInput
              label="Producer"
              placeholder="e.g. Bodega Los Andes"
              key={form.key("producer")}
              {...form.getInputProps("producer")}
            />
            <TextInput
              label="Region"
              placeholder="e.g. Mendoza"
              key={form.key("region")}
              {...form.getInputProps("region")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={4}>Image</Title>
          </div>

          <ImageUpload
            value={imageUrl}
            onChange={(url) => form.setFieldValue("imageUrl", url)}
          />

          <Divider />

          <div>
            <Title order={4}>Pricing & stock</Title>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label="Price"
              placeholder="0.00"
              inputMode="decimal"
              withAsterisk
              key={form.key("price")}
              {...form.getInputProps("price")}
            />
            <NumberInput
              label="Stock"
              min={0}
              step={1}
              allowDecimal={false}
              key={form.key("stock")}
              {...form.getInputProps("stock")}
            />
            <TextInput
              label="Alcohol (%)"
              placeholder="e.g. 13.5"
              inputMode="decimal"
              key={form.key("alcohol")}
              {...form.getInputProps("alcohol")}
            />
            <TextInput
              label="Bottle size"
              placeholder="e.g. 750ml"
              key={form.key("bottleSize")}
              {...form.getInputProps("bottleSize")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={4}>Description</Title>
          </div>

          <Textarea
            label="Description"
            placeholder="Short description shown on the product page."
            autosize
            minRows={2}
            key={form.key("description")}
            {...form.getInputProps("description")}
          />
          <Textarea
            label="Tasting notes"
            placeholder="Optional tasting notes."
            autosize
            minRows={2}
            key={form.key("tastingNotes")}
            {...form.getInputProps("tastingNotes")}
          />

          <Divider />

          <div>
            <Title order={4}>Category attributes</Title>
            <Text c="dimmed" size="sm">
              Fields specific to the selected category.
            </Text>
          </div>

          {attributeFields.length === 0 ? (
            <Text c="dimmed" size="sm">
              Select a category to add category-specific attributes.
            </Text>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {attributeFields.map((field) => {
                const path = `attributes.${field.name}`;
                if (field.type === "select") {
                  return (
                    <Select
                      key={form.key(path)}
                      label={field.label}
                      placeholder="Select…"
                      clearable
                      data={(field.options ?? []).map((option) => ({
                        value: option,
                        label: option,
                      }))}
                      {...form.getInputProps(path)}
                    />
                  );
                }
                return (
                  <TextInput
                    key={form.key(path)}
                    label={field.label}
                    placeholder={field.placeholder}
                    {...form.getInputProps(path)}
                  />
                );
              })}
            </SimpleGrid>
          )}

          <Divider />

          <div>
            <Title order={4}>Visibility</Title>
          </div>

          <Switch
            label="Active"
            description="Inactive products are hidden from the public catalog."
            key={form.key("isPublished")}
            {...form.getInputProps("isPublished", { type: "checkbox" })}
          />

          <Group justify="flex-end" mt="md">
            <Button
              component="a"
              href="/admin/products"
              variant="default"
              radius="md"
            >
              Cancel
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {productId ? "Save changes" : "Create product"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

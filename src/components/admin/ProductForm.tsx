"use client";

import { useState } from "react";
import {
  Alert,
  Autocomplete,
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
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  createProduct,
  updateProduct,
  type ProductInput,
} from "@/lib/admin-actions";
import {
  type AttributeSchemaMap,
  getAttributeFields,
  humanizeAttributeName,
} from "@/lib/attributes";
import type { CategorySelectOption } from "@/lib/categories";

import adminClasses from "./admin.module.css";
import { ImageUpload } from "./ImageUpload";

type ProductFormProps = {
  categoryOptions: CategorySelectOption[];
  initialValues: ProductInput;
  /** Attribute definitions grouped by category id, resolved from the database. */
  attributeSchemas: AttributeSchemaMap;
  /** Existing producer/region values for this store; free text is still allowed. */
  lookups: { producers: string[]; regions: string[] };
  /** When set, the form edits this product instead of creating a new one. */
  productId?: string;
};

export function ProductForm({
  categoryOptions,
  initialValues,
  attributeSchemas,
  lookups,
  productId,
}: ProductFormProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("ProductForm");
  const tAttributes = useTranslations("Attributes");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm({
    mode: "uncontrolled",
    initialValues,
    validate: {
      name: isNotEmpty(t("validation.nameRequired")),
      categoryId: isNotEmpty(t("validation.categoryRequired")),
      price: (value) => {
        if (!value.trim()) {
          return t("validation.priceRequired");
        }
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? null : t("validation.priceInvalid");
      },
      alcohol: (value) => {
        if (!value.trim()) {
          return null;
        }
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? null : t("validation.alcoholInvalid");
      },
      stock: isInRange({ min: 0 }, t("validation.stockInvalid")),
    },
  });

  const categoryId = form.useWatchValue("categoryId");
  const imageUrl = form.useWatchValue("imageUrl");

  const categoryById = new Map(
    categoryOptions.map((category) => [category.value, category])
  );
  const parentById = new Map<string, string | null>(
    categoryOptions.map((category) => [category.value, category.parentId])
  );

  const selectedCategory = categoryId ? categoryById.get(categoryId) : undefined;
  const attributeFields = selectedCategory
    ? getAttributeFields(selectedCategory.value, parentById, attributeSchemas)
    : [];

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const selected = values.categoryId
      ? categoryById.get(values.categoryId)
      : undefined;
    const fields = selected
      ? getAttributeFields(selected.value, parentById, attributeSchemas)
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

    router.push("/admin/products");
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
              key={form.key("name")}
              {...form.getInputProps("name")}
            />
            <Select
              label={t("category")}
              placeholder={t("categoryPlaceholder")}
              data={categoryOptions.map((category) => ({
                value: category.value,
                label: category.label,
              }))}
              searchable
              withAsterisk
              key={form.key("categoryId")}
              {...form.getInputProps("categoryId")}
            />
            <Autocomplete
              label={t("producer")}
              placeholder={t("producerPlaceholder")}
              data={lookups.producers}
              maxDropdownHeight={220}
              key={form.key("producer")}
              {...form.getInputProps("producer")}
            />
            <Autocomplete
              label={t("region")}
              placeholder={t("regionPlaceholder")}
              data={lookups.regions}
              maxDropdownHeight={220}
              key={form.key("region")}
              {...form.getInputProps("region")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={2} size="h4">{t("sectionImage")}</Title>
          </div>

          <ImageUpload
            value={imageUrl}
            onChange={(url) => form.setFieldValue("imageUrl", url)}
          />

          <Divider />

          <div>
            <Title order={2} size="h4">{t("sectionPricing")}</Title>
          </div>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={t("price")}
              placeholder={t("pricePlaceholder")}
              inputMode="decimal"
              withAsterisk
              key={form.key("price")}
              {...form.getInputProps("price")}
            />
            <NumberInput
              label={t("stock")}
              min={0}
              step={1}
              allowDecimal={false}
              key={form.key("stock")}
              {...form.getInputProps("stock")}
            />
            <TextInput
              label={t("alcohol")}
              placeholder={t("alcoholPlaceholder")}
              inputMode="decimal"
              key={form.key("alcohol")}
              {...form.getInputProps("alcohol")}
            />
            <TextInput
              label={t("bottleSize")}
              placeholder={t("bottleSizePlaceholder")}
              key={form.key("bottleSize")}
              {...form.getInputProps("bottleSize")}
            />
          </SimpleGrid>

          <Divider />

          <div>
            <Title order={2} size="h4">{t("sectionDescription")}</Title>
          </div>

          <Textarea
            label={t("description")}
            placeholder={t("descriptionPlaceholder")}
            autosize
            minRows={2}
            key={form.key("description")}
            {...form.getInputProps("description")}
          />
          <Textarea
            label={t("tastingNotes")}
            placeholder={t("tastingNotesPlaceholder")}
            autosize
            minRows={2}
            key={form.key("tastingNotes")}
            {...form.getInputProps("tastingNotes")}
          />

          <Divider />

          <div>
            <Title order={2} size="h4">{t("sectionAttributes")}</Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionAttributesDescription")}
            </Text>
          </div>

          {attributeFields.length === 0 ? (
            <Text className={adminClasses.muted} size="sm">
              {t("selectCategoryHint")}
            </Text>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {attributeFields.map((field) => {
                const path = `attributes.${field.name}`;
                const label = tAttributes.has(field.name)
                  ? tAttributes(field.name)
                  : humanizeAttributeName(field.name);
                const placeholder =
                  field.placeholder ??
                  (tAttributes.has(`${field.name}Placeholder`)
                    ? tAttributes(`${field.name}Placeholder`)
                    : undefined);

                if (field.type === "SELECT") {
                  return (
                    <Select
                      key={form.key(path)}
                      label={label}
                      placeholder={t("selectPlaceholder")}
                      clearable
                      data={field.options.map((option) => ({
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
                    label={label}
                    placeholder={placeholder}
                    {...form.getInputProps(path)}
                  />
                );
              })}
            </SimpleGrid>
          )}

          <Divider />

          <div>
            <Title order={2} size="h4">{t("sectionVisibility")}</Title>
          </div>

          <Switch
            label={t("active")}
            description={t("activeDescription")}
            key={form.key("isPublished")}
            {...form.getInputProps("isPublished", { type: "checkbox" })}
          />

          <Group justify="flex-end" mt="md">
            <Button
              component="a"
              href={`/${locale}/admin/products`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {productId ? t("save") : t("create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

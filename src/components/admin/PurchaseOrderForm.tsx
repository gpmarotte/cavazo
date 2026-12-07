"use client";

import { useState } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { isNotEmpty, useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  createPurchaseOrder,
  updatePurchaseOrder,
  type PurchaseOrderInput,
} from "@/lib/supplier-order-actions";

import adminClasses from "./admin.module.css";

export type PurchaseSupplierOption = {
  id: string;
  name: string;
  isActive: boolean;
};

export type PurchaseProductOption = {
  id: string;
  name: string;
};

type PurchaseLine = {
  productId: string;
  qty: number | string;
};

type PurchaseFormValues = {
  supplierId: string;
  reference: string;
  expectedAt: string;
  notes: string;
  items: PurchaseLine[];
};

/**
 * Create/edit form for a supplier purchase order. Only drafts reach this form;
 * created orders start as DRAFT and move through the status control.
 */
export function PurchaseOrderForm({
  suppliers,
  products,
  initialValues,
  orderId,
}: {
  suppliers: PurchaseSupplierOption[];
  products: PurchaseProductOption[];
  initialValues: PurchaseFormValues;
  orderId?: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("PurchaseOrderForm");
  const tErrors = useTranslations("Errors");
  const [formError, setFormError] = useState<string | null>(null);

  const productData = products.map((product) => ({
    value: product.id,
    label: product.name,
  }));

  const form = useForm<PurchaseFormValues>({
    initialValues,
    validate: {
      supplierId: isNotEmpty(t("validation.supplierRequired")),
      reference: (value) =>
        value.trim().length > 100 ? t("validation.textTooLong") : null,
      notes: (value) =>
        value.trim().length > 2000 ? t("validation.textTooLong") : null,
      items: {
        productId: isNotEmpty(t("validation.productRequired")),
        qty: (value) => {
          const qty = Number(value);
          return Number.isFinite(qty) && qty >= 1
            ? null
            : t("validation.quantityInvalid");
        },
      },
    },
  });

  const handleSubmit = form.onSubmit(async (values) => {
    setFormError(null);

    const input: PurchaseOrderInput = {
      supplierId: values.supplierId,
      reference: values.reference,
      expectedAt: values.expectedAt,
      notes: values.notes,
      items: values.items.map((line) => ({
        productId: line.productId,
        qty: Number(line.qty),
      })),
    };

    const result = orderId
      ? await updatePurchaseOrder(orderId, input)
      : await createPurchaseOrder(input);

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
      setFormError(tErrors(result.error, result.values));
      return;
    }

    notifications.show({
      color: "green",
      title: t("savedTitle"),
      message: t("savedMessage"),
    });
    // Open the order in view mode; drafts expose an explicit Edit button.
    router.push(`/admin/purchases/${result.orderId}`);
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
              {t("sectionOrder")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionOrderDescription")}
            </Text>
          </div>

          <Select
            label={t("supplier")}
            placeholder={t("supplierPlaceholder")}
            searchable
            withAsterisk
            nothingFoundMessage={t("noResults")}
            data={suppliers.map((supplier) => ({
              value: supplier.id,
              label: supplier.isActive
                ? supplier.name
                : `${supplier.name} — ${t("inactiveSupplier")}`,
            }))}
            {...form.getInputProps("supplierId")}
          />

          <Group align="flex-start" gap="md" wrap="wrap">
            <TextInput
              label={t("reference")}
              placeholder={t("referencePlaceholder")}
              style={{ flex: 1, minWidth: 220 }}
              {...form.getInputProps("reference")}
            />
            <TextInput
              label={t("expectedAt")}
              type="date"
              style={{ flex: 1, minWidth: 220 }}
              {...form.getInputProps("expectedAt")}
            />
          </Group>

          <Divider />

          <div>
            <Title order={2} size="h4">
              {t("sectionItems")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionItemsDescription")}
            </Text>
          </div>

          <Stack gap="md">
            {form.values.items.map((item, index) => (
              <Paper key={form.key(`items.${index}`)} withBorder p="md" radius="md">
                <Stack gap="sm">
                  <Group justify="space-between" align="center">
                    <Text fw={600} size="sm">
                      {t("itemNumber", { number: index + 1 })}
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      aria-label={t("removeItem")}
                      disabled={form.values.items.length === 1}
                      onClick={() => form.removeListItem("items", index)}
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>

                  <Select
                    label={t("product")}
                    placeholder={t("productPlaceholder")}
                    searchable
                    nothingFoundMessage={t("noResults")}
                    data={productData}
                    {...form.getInputProps(`items.${index}.productId`)}
                  />

                  <NumberInput
                    label={t("quantity")}
                    min={1}
                    allowDecimal={false}
                    clampBehavior="strict"
                    w={140}
                    {...form.getInputProps(`items.${index}.qty`)}
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>

          <Group>
            <Button
              variant="light"
              leftSection={<IconPlus size={16} />}
              onClick={() =>
                form.insertListItem("items", { productId: "", qty: 1 })
              }
            >
              {t("addItem")}
            </Button>
          </Group>

          <Textarea
            label={t("notes")}
            placeholder={t("notesPlaceholder")}
            autosize
            minRows={2}
            {...form.getInputProps("notes")}
          />

          <Group justify="flex-end" mt="md" gap="sm">
            <Button
              component="a"
              href={`/${locale}/admin/purchases`}
              variant="default"
              radius="md"
            >
              {t("cancel")}
            </Button>
            <Button type="submit" radius="md" loading={form.submitting}>
              {orderId ? t("save") : t("create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

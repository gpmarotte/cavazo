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
  Title,
} from "@mantine/core";
import { isNotEmpty, useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { formatCents, formatPrice, priceToCents } from "@/lib/format";
import { createOrderForUser } from "@/lib/order-actions";

import adminClasses from "./admin.module.css";

export type OrderFormCustomer = {
  id: string;
  name: string | null;
  email: string;
};

export type OrderFormProduct = {
  id: string;
  name: string;
  price: string;
  stock: number;
};

type OrderLine = {
  productId: string;
  qty: number | string;
};

type OrderFormValues = {
  customerId: string;
  items: OrderLine[];
};

/**
 * Admin form for creating an order on behalf of an existing customer. The
 * customer is searchable, each product row is a searchable select, and the
 * total is previewed from the catalog prices (the server recomputes it).
 */
export function OrderForm({
  customers,
  products,
  currency,
}: {
  customers: OrderFormCustomer[];
  products: OrderFormProduct[];
  currency: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("AdminNewOrder");
  const tErrors = useTranslations("Errors");
  const [submitting, setSubmitting] = useState(false);

  const productData = products.map((product) => ({
    value: product.id,
    label: `${product.name} — ${formatPrice(product.price, locale, currency)}`,
  }));
  const prices = new Map(
    products.map((product) => [product.id, priceToCents(product.price)])
  );

  const form = useForm<OrderFormValues>({
    initialValues: {
      customerId: "",
      items: [{ productId: "", qty: 1 }],
    },
    validate: {
      customerId: isNotEmpty(t("validation.customerRequired")),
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

  const totalCents = form.values.items.reduce((acc, line) => {
    const cents = prices.get(line.productId);
    const qty = Number(line.qty);
    return cents != null && Number.isFinite(qty) ? acc + cents * qty : acc;
  }, 0);

  const handleSubmit = form.onSubmit(async (values) => {
    setSubmitting(true);
    const result = await createOrderForUser(
      values.customerId,
      values.items.map((line) => ({
        productId: line.productId,
        qty: Number(line.qty),
      })),
      locale
    );
    setSubmitting(false);

    if (result.ok) {
      notifications.show({
        color: "green",
        title: t("createdTitle"),
        message: t("createdMessage"),
      });
      router.push(`/admin/orders/${result.orderId}`);
      router.refresh();
    } else {
      notifications.show({
        color: "red",
        title: t("createFailedTitle"),
        message: tErrors(result.error),
      });
    }
  });

  if (products.length === 0) {
    return (
      <Alert
        color="yellow"
        variant="light"
        icon={<IconAlertCircle size={16} />}
        title={t("noProductsTitle")}
      >
        {t("noProductsText")}
      </Alert>
    );
  }

  return (
    <Paper withBorder p="xl" radius="md">
      <form onSubmit={handleSubmit} className={adminClasses.form}>
        <Stack gap="lg">
          <div>
            <Title order={2} size="h4">
              {t("sectionCustomer")}
            </Title>
            <Text className={adminClasses.muted} size="sm">
              {t("sectionCustomerDescription")}
            </Text>
          </div>

          <Select
            label={t("customer")}
            placeholder={t("customerPlaceholder")}
            searchable
            withAsterisk
            nothingFoundMessage={t("noResults")}
            data={customers.map((customer) => ({
              value: customer.id,
              label: customer.name
                ? `${customer.name} (${customer.email})`
                : customer.email,
            }))}
            {...form.getInputProps("customerId")}
          />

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

                  <Group align="flex-start" gap="md" wrap="nowrap">
                    <Select
                      style={{ flex: 1 }}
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
                      w={120}
                      {...form.getInputProps(`items.${index}.qty`)}
                    />
                  </Group>

                  {item.productId && prices.has(item.productId) ? (
                    <Text size="sm" className={adminClasses.muted}>
                      {t("lineTotal", {
                        price: formatCents(
                          (prices.get(item.productId) ?? 0) *
                            (Number(item.qty) || 0),
                          locale,
                          currency
                        ),
                      })}
                    </Text>
                  ) : null}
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

          <Paper withBorder p="md" radius="md">
            <Group justify="space-between" align="center">
              <div>
                <Text size="sm" className={adminClasses.muted}>
                  {t("totalLabel")}
                </Text>
                <Text fw={700} size="xl">
                  {formatCents(totalCents, locale, currency)}
                </Text>
              </div>
              <Button type="submit" size="md" radius="md" loading={submitting}>
                {t("submit")}
              </Button>
            </Group>
          </Paper>
        </Stack>
      </form>
    </Paper>
  );
}

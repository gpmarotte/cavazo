import { notFound } from "next/navigation";
import { Group, Paper, Stack, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { DeletePurchaseOrderButton } from "@/components/admin/DeletePurchaseOrderButton";
import { PurchaseOrderForm } from "@/components/admin/PurchaseOrderForm";
import adminClasses from "@/components/admin/admin.module.css";
import { redirect } from "@/i18n/navigation";
import { getAdminProducts } from "@/lib/admin";
import { requireRole } from "@/lib/roles";
import { getPurchaseOrder } from "@/lib/supplier-orders";
import { getAdminSuppliers } from "@/lib/suppliers";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/purchases/[id]/edit">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminEditPurchase") };
}

export const instant = false;

function dateInputValue(value: Date | null): string {
  if (!value) {
    return "";
  }
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${value.getFullYear()}-${month}-${day}`;
}

export default async function EditPurchaseOrderPage(
  props: PageProps<"/[locale]/admin/purchases/[id]/edit">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;
  const [order, suppliers, products, locale] = await Promise.all([
    getPurchaseOrder(id),
    getAdminSuppliers(),
    getAdminProducts(),
    getLocale(),
  ]);

  if (!order) {
    notFound();
  }

  if (order.status !== "DRAFT") {
    redirect({ href: `/admin/purchases/${id}`, locale });
  }

  const t = await getTranslations("AdminPurchasePage");
  const number = order.id.slice(-6).toUpperCase();

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("editTitle")}</Title>
        <Text className={adminClasses.muted}>
          {t.rich("editSubtitle", {
            number,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      <PurchaseOrderForm
        orderId={order.id}
        suppliers={suppliers.map(({ id: supplierId, name, isActive }) => ({
          id: supplierId,
          name,
          isActive,
        }))}
        products={products.map(({ id: productId, name }) => ({
          id: productId,
          name,
        }))}
        initialValues={{
          supplierId: order.supplier.id,
          reference: order.reference ?? "",
          expectedAt: dateInputValue(order.expectedAt),
          notes: order.notes ?? "",
          items: order.items.map((item) => ({
            productId: item.productId ?? "",
            qty: item.qty,
          })),
        }}
      />

      <Paper
        withBorder
        p="md"
        radius="md"
        style={{ borderColor: "var(--mantine-color-red-6)" }}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <div>
            <Title order={2} size="h5" c="red">
              {t("dangerTitle")}
            </Title>
            <Text size="sm" className={adminClasses.muted}>
              {t("dangerDescription")}
            </Text>
          </div>
          <DeletePurchaseOrderButton orderId={order.id} orderNumber={number} />
        </Group>
      </Paper>
    </Stack>
  );
}

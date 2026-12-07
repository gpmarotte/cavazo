import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { PurchaseOrderForm } from "@/components/admin/PurchaseOrderForm";
import adminClasses from "@/components/admin/admin.module.css";
import { getAdminProducts } from "@/lib/admin";
import { requireRole } from "@/lib/roles";
import { getAdminSuppliers } from "@/lib/suppliers";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/purchases/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewPurchase") };
}

export const instant = false;

export default async function NewPurchaseOrderPage() {
  await requireRole("STORE_ADMIN");

  const [suppliers, products] = await Promise.all([
    getAdminSuppliers(),
    getAdminProducts(),
  ]);
  const t = await getTranslations("AdminPurchasePage");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("newTitle")}</Title>
        <Text className={adminClasses.muted}>{t("newSubtitle")}</Text>
      </div>

      <PurchaseOrderForm
        suppliers={suppliers.map(({ id, name, isActive }) => ({
          id,
          name,
          isActive,
        }))}
        products={products.map(({ id, name }) => ({ id, name }))}
        initialValues={{
          supplierId: "",
          reference: "",
          expectedAt: "",
          notes: "",
          items: [{ productId: "", qty: 1 }],
        }}
      />
    </Stack>
  );
}

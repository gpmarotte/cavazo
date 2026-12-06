import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { OrderForm } from "@/components/admin/OrderForm";
import adminClasses from "@/components/admin/admin.module.css";
import { getOrderFormProducts } from "@/lib/admin";
import { requireRole } from "@/lib/roles";
import { getStoreCurrency } from "@/lib/store";
import { getAdminUsers } from "@/lib/users";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/orders/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewOrder") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function NewOrderPage() {
  await requireRole("STORE_ADMIN");

  const [users, products, currency] = await Promise.all([
    getAdminUsers(),
    getOrderFormProducts(),
    getStoreCurrency(),
  ]);
  const t = await getTranslations("AdminNewOrder");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text className={adminClasses.muted}>{t("subtitle")}</Text>
      </div>

      <OrderForm
        customers={users.map(({ id, name, email }) => ({ id, name, email }))}
        products={products}
        currency={currency}
      />
    </Stack>
  );
}

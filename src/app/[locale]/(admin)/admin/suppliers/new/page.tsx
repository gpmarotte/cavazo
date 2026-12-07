import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { SupplierForm } from "@/components/admin/SupplierForm";
import adminClasses from "@/components/admin/admin.module.css";
import { requireRole } from "@/lib/roles";
import type { SupplierInput } from "@/lib/supplier-actions";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/suppliers/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewSupplier") };
}

export const instant = false;

const initialValues: SupplierInput = {
  name: "",
  contactName: "",
  email: "",
  phone: "",
  whatsappUrl: "",
  isActive: true,
  taxId: "",
  address: "",
  country: "",
  website: "",
  paymentTerms: "",
  notes: "",
};

export default async function NewSupplierPage() {
  await requireRole("STORE_ADMIN");
  const t = await getTranslations("AdminSupplierPage");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("newTitle")}</Title>
        <Text className={adminClasses.muted}>{t("newSubtitle")}</Text>
      </div>

      <SupplierForm initialValues={initialValues} />
    </Stack>
  );
}

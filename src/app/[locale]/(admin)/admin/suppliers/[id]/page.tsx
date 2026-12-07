import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { SupplierForm } from "@/components/admin/SupplierForm";
import adminClasses from "@/components/admin/admin.module.css";
import { requireRole } from "@/lib/roles";
import type { SupplierInput } from "@/lib/supplier-actions";
import { getAdminSupplier } from "@/lib/suppliers";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/suppliers/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminEditSupplier") };
}

export const instant = false;

export default async function EditSupplierPage(
  props: PageProps<"/[locale]/admin/suppliers/[id]">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;
  const supplier = await getAdminSupplier(id);

  if (!supplier) {
    notFound();
  }

  const t = await getTranslations("AdminSupplierPage");

  const initialValues: SupplierInput = {
    name: supplier.name,
    contactName: supplier.contactName ?? "",
    email: supplier.email ?? "",
    phone: supplier.phone ?? "",
    whatsappUrl: supplier.whatsappUrl ?? "",
    isActive: supplier.isActive,
    taxId: supplier.taxId ?? "",
    address: supplier.address ?? "",
    country: supplier.country ?? "",
    website: supplier.website ?? "",
    paymentTerms: supplier.paymentTerms ?? "",
    notes: supplier.notes ?? "",
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("editTitle")}</Title>
        <Text className={adminClasses.muted}>
          {t.rich("editSubtitle", {
            name: supplier.name,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      <SupplierForm initialValues={initialValues} supplierId={supplier.id} />
    </Stack>
  );
}

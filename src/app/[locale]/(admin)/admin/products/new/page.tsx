import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { ProductForm } from "@/components/admin/ProductForm";
import adminClasses from "@/components/admin/admin.module.css";
import {
  getAdminAttributeSchemaMap,
  getAdminCategories,
  getAdminProductLookups,
} from "@/lib/admin";
import { collectAttributeNames, emptyAttributes } from "@/lib/attributes";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";
import type { ProductInput } from "@/lib/admin-actions";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/products/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewProduct") };
}

export const instant = false;

export default async function NewProductPage() {
  await requireRole("STORE_ADMIN");

  const [categories, attributeSchemas, lookups] = await Promise.all([
    getAdminCategories(),
    getAdminAttributeSchemaMap(),
    getAdminProductLookups(),
  ]);
  const categoryOptions = buildCategorySelectOptions(categories);
  const attributeNames = collectAttributeNames(attributeSchemas);
  const t = await getTranslations("AdminProductPage");

  const initialValues: ProductInput = {
    name: "",
    categoryId: "",
    producer: "",
    region: "",
    alcohol: "",
    bottleSize: "",
    price: "",
    stock: 0,
    imageUrl: "",
    description: "",
    tastingNotes: "",
    isPublished: true,
    attributes: emptyAttributes(attributeNames),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("newTitle")}</Title>
        <Text className={adminClasses.muted}>{t("newSubtitle")}</Text>
      </div>

      <ProductForm
        categoryOptions={categoryOptions}
        initialValues={initialValues}
        attributeSchemas={attributeSchemas}
        lookups={lookups}
      />
    </Stack>
  );
}

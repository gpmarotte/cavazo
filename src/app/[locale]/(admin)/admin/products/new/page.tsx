import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminCategories } from "@/lib/admin";
import { emptyAttributes } from "@/lib/attributes";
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
  await requireRole("ADMIN");

  const categories = await getAdminCategories();
  const categoryOptions = buildCategorySelectOptions(categories);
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
    isPublished: false,
    attributes: emptyAttributes(),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("newTitle")}</Title>
        <Text c="dimmed">{t("newSubtitle")}</Text>
      </div>

      <ProductForm
        categoryOptions={categoryOptions}
        initialValues={initialValues}
      />
    </Stack>
  );
}

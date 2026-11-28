import { Stack, Text, Title } from "@mantine/core";

import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminCategories } from "@/lib/admin";
import { emptyAttributes } from "@/lib/attributes";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";
import type { ProductInput } from "@/lib/admin-actions";

export const metadata = {
  title: "New product — Cavazo Admin",
};

export const instant = false;

export default async function NewProductPage() {
  await requireRole("ADMIN");

  const categories = await getAdminCategories();
  const categoryOptions = buildCategorySelectOptions(categories);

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
        <Title order={1}>New product</Title>
        <Text c="dimmed">Add a product to the catalog.</Text>
      </div>

      <ProductForm
        categoryOptions={categoryOptions}
        initialValues={initialValues}
      />
    </Stack>
  );
}

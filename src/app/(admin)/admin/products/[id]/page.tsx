import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";

import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminCategories, getAdminProduct } from "@/lib/admin";
import type { ProductInput } from "@/lib/admin-actions";
import { attributesToFormValues } from "@/lib/attributes";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Edit product — Cavazo Admin",
};

export const instant = false;

export default async function EditProductPage(
  props: PageProps<"/admin/products/[id]">
) {
  await requireRole("ADMIN");
  const { id } = await props.params;

  const [product, categories] = await Promise.all([
    getAdminProduct(id),
    getAdminCategories(),
  ]);

  if (!product) {
    notFound();
  }

  const categoryOptions = buildCategorySelectOptions(categories);

  const initialValues: ProductInput = {
    name: product.name,
    categoryId: product.categoryId,
    producer: product.producer ?? "",
    region: product.region ?? "",
    alcohol: product.alcohol ?? "",
    bottleSize: product.bottleSize ?? "",
    price: product.price,
    stock: product.stock,
    imageUrl: product.imageUrl ?? "",
    description: product.description ?? "",
    tastingNotes: product.tastingNotes ?? "",
    isPublished: product.isPublished,
    attributes: attributesToFormValues(product.attributes),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>Edit product</Title>
        <Text c="dimmed">
          Update{" "}
          <Text component="span" inherit fw={600}>
            {product.name}
          </Text>
          .
        </Text>
      </div>

      <ProductForm
        categoryOptions={categoryOptions}
        initialValues={initialValues}
        productId={product.id}
      />
    </Stack>
  );
}

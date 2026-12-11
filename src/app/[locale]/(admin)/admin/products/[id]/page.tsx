import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { ProductForm } from "@/components/admin/ProductForm";
import adminClasses from "@/components/admin/admin.module.css";
import {
  getAdminAttributeSchemaMap,
  getAdminCategories,
  getAdminProduct,
  getAdminProductLookups,
} from "@/lib/admin";
import type { ProductInput } from "@/lib/admin-actions";
import {
  attributesToFormValues,
  collectAttributeNames,
} from "@/lib/attributes";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/products/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminEditProduct") };
}

export const instant = false;

export default async function EditProductPage(
  props: PageProps<"/[locale]/admin/products/[id]">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;

  const [product, categories, attributeSchemas, lookups] = await Promise.all([
    getAdminProduct(id),
    getAdminCategories(),
    getAdminAttributeSchemaMap(),
    getAdminProductLookups(),
  ]);

  if (!product) {
    notFound();
  }

  const categoryOptions = buildCategorySelectOptions(categories);
  const attributeNames = collectAttributeNames(attributeSchemas);
  const t = await getTranslations("AdminProductPage");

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
    attributes: attributesToFormValues(product.attributes, attributeNames),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("editTitle")}</Title>
        <Text className={adminClasses.muted}>
          {t.rich("editSubtitle", {
            name: product.name,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      <ProductForm
        categoryOptions={categoryOptions}
        initialValues={initialValues}
        attributeSchemas={attributeSchemas}
        lookups={lookups}
        productId={product.id}
      />
    </Stack>
  );
}

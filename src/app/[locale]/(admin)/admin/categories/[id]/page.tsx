import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { CategoryForm } from "@/components/admin/CategoryForm";
import adminClasses from "@/components/admin/admin.module.css";
import {
  getAdminCategories,
  getAdminCategory,
  getAdminCategoryAttributes,
  getCategoryAttributeUsage,
} from "@/lib/admin";
import type { CategoryInput } from "@/lib/category-actions";
import {
  buildCategorySelectOptions,
  getCategorySubtreeIds,
} from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/categories/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminEditCategory") };
}

export const instant = false;

export default async function EditCategoryPage(
  props: PageProps<"/[locale]/admin/categories/[id]">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;

  const [category, categories, attributes, attributeUsage] = await Promise.all([
    getAdminCategory(id),
    getAdminCategories(),
    getAdminCategoryAttributes(id),
    getCategoryAttributeUsage(id),
  ]);

  if (!category) {
    notFound();
  }

  const excludedParentIds = getCategorySubtreeIds(categories, id);
  const parentOptions = buildCategorySelectOptions(categories).filter(
    (option) => !excludedParentIds.has(option.value)
  );
  const t = await getTranslations("AdminCategoryPage");

  const initialValues: CategoryInput = {
    name: category.name,
    slug: category.slug,
    parentId: category.parentId,
    attributes: attributes.map((attribute) => ({
      name: attribute.name,
      type: attribute.type,
      options: attribute.options,
      placeholder: attribute.placeholder,
      position: attribute.position,
    })),
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("editTitle")}</Title>
        <Text className={adminClasses.muted}>
          {t.rich("editSubtitle", {
            name: category.name,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      <CategoryForm
        parentOptions={parentOptions}
        initialValues={initialValues}
        attributeUsage={attributeUsage}
        categoryId={category.id}
      />
    </Stack>
  );
}

import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";

import { CategoryForm } from "@/components/admin/CategoryForm";
import { getAdminCategories, getAdminCategory } from "@/lib/admin";
import type { CategoryInput } from "@/lib/category-actions";
import {
  buildCategorySelectOptions,
  getCategorySubtreeIds,
} from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Edit category — Cavazo Admin",
};

export const instant = false;

export default async function EditCategoryPage(
  props: PageProps<"/admin/categories/[id]">
) {
  await requireRole("ADMIN");
  const { id } = await props.params;

  const [category, categories] = await Promise.all([
    getAdminCategory(id),
    getAdminCategories(),
  ]);

  if (!category) {
    notFound();
  }

  const excludedParentIds = getCategorySubtreeIds(categories, id);
  const parentOptions = buildCategorySelectOptions(categories).filter(
    (option) => !excludedParentIds.has(option.value)
  );

  const initialValues: CategoryInput = {
    name: category.name,
    slug: category.slug,
    parentId: category.parentId,
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>Edit category</Title>
        <Text c="dimmed">
          Update{" "}
          <Text component="span" inherit fw={600}>
            {category.name}
          </Text>
          .
        </Text>
      </div>

      <CategoryForm
        parentOptions={parentOptions}
        initialValues={initialValues}
        categoryId={category.id}
      />
    </Stack>
  );
}

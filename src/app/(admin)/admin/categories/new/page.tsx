import { Stack, Text, Title } from "@mantine/core";

import { CategoryForm } from "@/components/admin/CategoryForm";
import { getAdminCategories } from "@/lib/admin";
import type { CategoryInput } from "@/lib/category-actions";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "New category — Cavazo Admin",
};

export const instant = false;

export default async function NewCategoryPage() {
  await requireRole("ADMIN");
  const categories = await getAdminCategories();
  const parentOptions = buildCategorySelectOptions(categories);

  const initialValues: CategoryInput = {
    name: "",
    slug: "",
    parentId: null,
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>New category</Title>
        <Text c="dimmed">Add a top-level category or a subcategory.</Text>
      </div>

      <CategoryForm
        parentOptions={parentOptions}
        initialValues={initialValues}
      />
    </Stack>
  );
}

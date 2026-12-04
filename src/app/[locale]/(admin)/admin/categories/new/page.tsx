import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { CategoryForm } from "@/components/admin/CategoryForm";
import adminClasses from "@/components/admin/admin.module.css";
import { getAdminCategories } from "@/lib/admin";
import type { CategoryInput } from "@/lib/category-actions";
import { buildCategorySelectOptions } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/categories/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewCategory") };
}

export const instant = false;

export default async function NewCategoryPage() {
  await requireRole("STORE_ADMIN");
  const categories = await getAdminCategories();
  const parentOptions = buildCategorySelectOptions(categories);
  const t = await getTranslations("AdminCategoryPage");

  const initialValues: CategoryInput = {
    name: "",
    slug: "",
    parentId: null,
    attributes: [],
  };

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("newTitle")}</Title>
        <Text className={adminClasses.muted}>{t("newSubtitle")}</Text>
      </div>

      <CategoryForm
        parentOptions={parentOptions}
        initialValues={initialValues}
      />
    </Stack>
  );
}

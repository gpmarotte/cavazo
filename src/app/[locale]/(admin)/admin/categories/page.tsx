import type { CSSProperties } from "react";
import {
  Box,
  Button,
  Group,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title,
} from "@mantine/core";
import {
  IconCornerDownRight,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { DeleteCategoryButton } from "@/components/admin/DeleteCategoryButton";
import { CopyDemoCategoriesButton } from "@/components/admin/CopyDemoCategoriesButton";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import {
  getAdminAttributeSchemaMap,
  getAdminCategoryList,
} from "@/lib/admin";
import { buildCategoryTreeItems } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/categories">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminCategories") };
}

export const instant = false;

export default async function AdminCategoriesPage() {
  await requireRole("STORE_ADMIN");
  const [categories, attributeSchemas] = await Promise.all([
    getAdminCategoryList(),
    getAdminAttributeSchemaMap(),
  ]);
  const treeItems = buildCategoryTreeItems(categories);
  const locale = await getLocale();
  const t = await getTranslations("AdminCategories");

  const parentById = new Map(
    categories.map((category) => [category.id, category.parentId])
  );

  // Subcategories inherit the nearest ancestor's fields; show that on the list
  // so "0" does not read as "products here have no attributes".
  const inheritedCount = (categoryId: string): number => {
    let parentId = parentById.get(categoryId) ?? null;
    const seen = new Set<string>();
    while (parentId && !seen.has(parentId)) {
      seen.add(parentId);
      const fields = attributeSchemas[parentId];
      if (fields && fields.length > 0) {
        return fields.length;
      }
      parentId = parentById.get(parentId) ?? null;
    }
    return 0;
  };

  const attributeSummary = (category: (typeof treeItems)[number]): string => {
    if (category.attributeCount > 0) {
      return t("attributeCount", { count: category.attributeCount });
    }
    const inherited = inheritedCount(category.id);
    return inherited > 0
      ? t("inheritedCount", { count: inherited })
      : t("noAttributes");
  };

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
        </div>
        <Button
          component="a"
          href={`/${locale}/admin/categories/new`}
          radius="md"
          leftSection={<IconPlus size={16} />}
        >
          {t("newCategory")}
        </Button>
      </Group>

      {treeItems.length === 0 ? (
        <Stack gap="sm" align="flex-start">
          <Text className={adminClasses.muted}>{t("empty")}</Text>
          <Text className={adminClasses.muted}>{t("emptyCopyHint")}</Text>
          <CopyDemoCategoriesButton />
        </Stack>
      ) : (
        <>
          <Box visibleFrom="sm">
            <TableScrollContainer minWidth={640}>
              <Table striped highlightOnHover>
                <TableThead>
                  <TableTr>
                    <TableTh>{t("colName")}</TableTh>
                    <TableTh>{t("colSlug")}</TableTh>
                    <TableTh>{t("colProducts")}</TableTh>
                    <TableTh>{t("colAttributes")}</TableTh>
                    <TableTh />
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {treeItems.map((category) => (
                    <TableTr key={category.id}>
                      <TableTd>
                        <Group
                          gap="xs"
                          wrap="nowrap"
                          style={{ paddingLeft: category.depth * 24 }}
                        >
                          {category.depth > 0 ? (
                            <IconCornerDownRight size={16} aria-hidden />
                          ) : null}
                          <Link
                            href={`/admin/categories/${category.id}`}
                            className={adminClasses.rowLink}
                          >
                            {category.name}
                          </Link>
                        </Group>
                      </TableTd>
                      <TableTd>
                        <Text className={adminClasses.muted}>
                          {category.slug}
                        </Text>
                      </TableTd>
                      <TableTd>{category.productCount}</TableTd>
                      <TableTd>{attributeSummary(category)}</TableTd>
                      <TableTd>
                        <Group gap="xs" justify="flex-end" wrap="nowrap">
                          <Button
                            component="a"
                            href={`/${locale}/admin/categories/${category.id}`}
                            variant="subtle"
                            size="xs"
                            leftSection={<IconPencil size={14} />}
                          >
                            {t("edit")}
                          </Button>
                          <DeleteCategoryButton
                            categoryId={category.id}
                            categoryName={category.name}
                          />
                        </Group>
                      </TableTd>
                    </TableTr>
                  ))}
                </TableTbody>
              </Table>
            </TableScrollContainer>
          </Box>

          <Stack
            component="ul"
            gap={0}
            className={adminClasses.mobileList}
            hiddenFrom="sm"
          >
            {treeItems.map((category) => (
              <Box component="li" key={category.id} className={adminClasses.mobileRow}>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div
                    style={
                      {
                        minWidth: 0,
                        paddingLeft: category.depth * 20,
                      } as CSSProperties
                    }
                  >
                    <span className={adminClasses.mobileIndent}>
                      {category.depth > 0 ? (
                        <IconCornerDownRight size={16} aria-hidden />
                      ) : null}
                      <Link
                        href={`/admin/categories/${category.id}`}
                        className={adminClasses.rowLink}
                      >
                        {category.name}
                      </Link>
                    </span>
                    <Text size="sm" className={adminClasses.muted} truncate>
                      {category.slug}
                    </Text>
                    <Text size="xs" className={adminClasses.muted}>
                      {attributeSummary(category)}
                    </Text>
                  </div>
                  <Text size="sm" className={adminClasses.muted}>
                    {t("productCount", { count: category.productCount })}
                  </Text>
                </Group>
                <Group justify="flex-end" gap={4} mt={8} wrap="nowrap">
                  <Button
                    component="a"
                    href={`/${locale}/admin/categories/${category.id}`}
                    variant="subtle"
                    size="sm"
                    leftSection={<IconPencil size={14} />}
                  >
                    {t("edit")}
                  </Button>
                  <DeleteCategoryButton
                    categoryId={category.id}
                    categoryName={category.name}
                  />
                </Group>
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}

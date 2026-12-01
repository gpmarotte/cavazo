import {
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
import { Link } from "@/i18n/navigation";
import { getAdminCategoryList } from "@/lib/admin";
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
  await requireRole("ADMIN");
  const categories = await getAdminCategoryList();
  const treeItems = buildCategoryTreeItems(categories);
  const locale = await getLocale();
  const t = await getTranslations("AdminCategories");

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text c="dimmed">{t("subtitle")}</Text>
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
        <Text c="dimmed">{t("empty")}</Text>
      ) : (
        <TableScrollContainer minWidth={640}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>{t("colName")}</TableTh>
                <TableTh>{t("colSlug")}</TableTh>
                <TableTh>{t("colProducts")}</TableTh>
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
                        style={{ textDecoration: "none" }}
                      >
                        <Text component="span" fw={600}>
                          {category.name}
                        </Text>
                      </Link>
                    </Group>
                  </TableTd>
                  <TableTd>
                    <Text c="dimmed">{category.slug}</Text>
                  </TableTd>
                  <TableTd>{category.productCount}</TableTd>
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
      )}
    </Stack>
  );
}

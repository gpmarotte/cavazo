import Link from "next/link";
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

import { DeleteCategoryButton } from "@/components/admin/DeleteCategoryButton";
import { getAdminCategoryList } from "@/lib/admin";
import { buildCategoryTreeItems } from "@/lib/categories";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Categories — Cavazo Admin",
};

export const instant = false;

export default async function AdminCategoriesPage() {
  await requireRole("ADMIN");
  const categories = await getAdminCategoryList();
  const treeItems = buildCategoryTreeItems(categories);

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>Categories</Title>
          <Text c="dimmed">Manage the hierarchical catalog category list.</Text>
        </div>
        <Button
          component="a"
          href="/admin/categories/new"
          radius="md"
          leftSection={<IconPlus size={16} />}
        >
          New category
        </Button>
      </Group>

      {treeItems.length === 0 ? (
        <Text c="dimmed">
          No categories yet. Create your first category to get started.
        </Text>
      ) : (
        <TableScrollContainer minWidth={640}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>Name</TableTh>
                <TableTh>Slug</TableTh>
                <TableTh>Products</TableTh>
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
                        href={`/admin/categories/${category.id}`}
                        variant="subtle"
                        size="xs"
                        leftSection={<IconPencil size={14} />}
                      >
                        Edit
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

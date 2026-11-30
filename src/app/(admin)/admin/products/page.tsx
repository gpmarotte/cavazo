import Link from "next/link";
import {
  Badge,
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
import { IconPencil } from "@tabler/icons-react";

import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import { getAdminProducts } from "@/lib/admin";
import { formatPrice } from "@/lib/format";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Products — Cavazo Admin",
};

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminProductsPage() {
  await requireRole("ADMIN");
  const products = await getAdminProducts();

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>Products</Title>
          <Text c="dimmed">Manage your catalog inventory.</Text>
        </div>
        <Button component="a" href="/admin/products/new" radius="md">
          New product
        </Button>
      </Group>

      {products.length === 0 ? (
        <Text c="dimmed">
          No products yet. Create your first product to get started.
        </Text>
      ) : (
        <TableScrollContainer minWidth={720}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>Name</TableTh>
                <TableTh>Category</TableTh>
                <TableTh>Price</TableTh>
                <TableTh>Stock</TableTh>
                <TableTh>Status</TableTh>
                <TableTh />
              </TableTr>
            </TableThead>
            <TableTbody>
              {products.map((product) => (
                <TableTr key={product.id}>
                  <TableTd>
                    <Link
                      href={`/admin/products/${product.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      <Text component="span" fw={600}>
                        {product.name}
                      </Text>
                    </Link>
                  </TableTd>
                  <TableTd>{product.categoryName}</TableTd>
                  <TableTd>{formatPrice(product.price)}</TableTd>
                  <TableTd>{product.stock}</TableTd>
                  <TableTd>
                    <Badge
                      color={product.isPublished ? "green" : "gray"}
                      variant="light"
                      tt="none"
                    >
                      {product.isPublished ? "Active" : "Inactive"}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <Group gap="xs" justify="flex-end" wrap="nowrap">
                      <Button
                        component="a"
                        href={`/admin/products/${product.id}`}
                        variant="subtle"
                        size="xs"
                        leftSection={<IconPencil size={14} />}
                      >
                        Edit
                      </Button>
                      <DeleteProductButton
                        productId={product.id}
                        productName={product.name}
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

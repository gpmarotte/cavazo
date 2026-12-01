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
import { getLocale, getTranslations } from "next-intl/server";

import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import { Link } from "@/i18n/navigation";
import { getAdminProducts } from "@/lib/admin";
import { formatPrice } from "@/lib/format";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/products">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminProducts") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminProductsPage() {
  await requireRole("ADMIN");
  const products = await getAdminProducts();
  const locale = await getLocale();
  const t = await getTranslations("AdminProducts");

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text c="dimmed">{t("subtitle")}</Text>
        </div>
        <Button component="a" href={`/${locale}/admin/products/new`} radius="md">
          {t("newProduct")}
        </Button>
      </Group>

      {products.length === 0 ? (
        <Text c="dimmed">{t("empty")}</Text>
      ) : (
        <TableScrollContainer minWidth={720}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>{t("colName")}</TableTh>
                <TableTh>{t("colCategory")}</TableTh>
                <TableTh>{t("colPrice")}</TableTh>
                <TableTh>{t("colStock")}</TableTh>
                <TableTh>{t("colStatus")}</TableTh>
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
                  <TableTd>{formatPrice(product.price, locale)}</TableTd>
                  <TableTd>{product.stock}</TableTd>
                  <TableTd>
                    <Badge
                      color={product.isPublished ? "green" : "gray"}
                      variant="light"
                      tt="none"
                    >
                      {product.isPublished ? t("active") : t("inactive")}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <Group gap="xs" justify="flex-end" wrap="nowrap">
                      <Button
                        component="a"
                        href={`/${locale}/admin/products/${product.id}`}
                        variant="subtle"
                        size="xs"
                        leftSection={<IconPencil size={14} />}
                      >
                        {t("edit")}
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

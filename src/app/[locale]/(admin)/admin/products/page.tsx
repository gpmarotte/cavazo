import {
  Badge,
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
import { IconPencil } from "@tabler/icons-react";
import { getLocale, getTranslations } from "next-intl/server";

import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { getAdminProducts, LOW_STOCK_THRESHOLD } from "@/lib/admin";
import { formatPrice } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { getStoreCurrency } from "@/lib/store";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/products">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminProducts") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminProductsPage(
  props: PageProps<"/[locale]/admin/products">
) {
  await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const currency = await getStoreCurrency();
  const t = await getTranslations("AdminProducts");
  const products = await getAdminProducts();

  const params = await props.searchParams;
  const stockFilter = first(params.stock) === "low";
  const draftFilter = first(params.published) === "false";

  const filtered = products.filter(
    (product) =>
      (!stockFilter ||
        (product.isPublished && product.stock <= LOW_STOCK_THRESHOLD)) &&
      (!draftFilter || !product.isPublished)
  );

  const activeFilter = stockFilter
    ? t("filterLowStock")
    : draftFilter
      ? t("filterUnpublished")
      : null;

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
        </div>
        <Button component="a" href={`/${locale}/admin/products/new`} radius="md">
          {t("newProduct")}
        </Button>
      </Group>

      {activeFilter ? (
        <Group gap="xs">
          <Badge variant="light" color="wine" tt="none" radius="sm" size="lg">
            {activeFilter}
          </Badge>
          <Button
            component="a"
            href={`/${locale}/admin/products`}
            variant="subtle"
            size="compact-sm"
          >
            {t("clearFilter")}
          </Button>
        </Group>
      ) : null}

      {products.length === 0 ? (
        <Text className={adminClasses.muted}>{t("empty")}</Text>
      ) : filtered.length === 0 ? (
        <Text className={adminClasses.muted}>{t("filteredEmpty")}</Text>
      ) : (
        <>
          <Box visibleFrom="sm">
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
                  {filtered.map((product) => (
                    <TableTr key={product.id}>
                      <TableTd>
                        <Link
                          href={`/admin/products/${product.id}`}
                          className={adminClasses.rowLink}
                        >
                          {product.name}
                        </Link>
                      </TableTd>
                      <TableTd>{product.categoryName}</TableTd>
                      <TableTd>
                        {formatPrice(product.price, locale, currency)}
                      </TableTd>
                      <TableTd>{product.stock}</TableTd>
                      <TableTd>
                        <Badge
                          color={product.isPublished ? "green" : "gray"}
                          variant="light"
                          tt="none"
                          className={
                            product.isPublished
                              ? adminClasses.activeBadge
                              : undefined
                          }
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
          </Box>

          <Stack
            component="ul"
            gap={0}
            className={adminClasses.mobileList}
            hiddenFrom="sm"
          >
            {filtered.map((product) => (
              <Box component="li" key={product.id} className={adminClasses.mobileRow}>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div style={{ minWidth: 0 }}>
                    <Link
                      href={`/admin/products/${product.id}`}
                      className={adminClasses.rowLink}
                    >
                      {product.name}
                    </Link>
                    <Text size="sm" className={adminClasses.muted} truncate>
                      {product.categoryName} ·{" "}
                      {formatPrice(product.price, locale, currency)}
                    </Text>
                  </div>
                  <Badge
                    color={product.isPublished ? "green" : "gray"}
                    variant="light"
                    tt="none"
                    className={
                      product.isPublished
                        ? adminClasses.activeBadge
                        : undefined
                    }
                  >
                    {product.isPublished ? t("active") : t("inactive")}
                  </Badge>
                </Group>

                <Group justify="space-between" align="center" mt={8}>
                  <Text size="sm" className={adminClasses.muted}>
                    {t("colStock")}:{" "}
                    <Text component="span" fw={600} inherit>
                      {product.stock}
                    </Text>
                  </Text>
                  <Group gap={4} wrap="nowrap">
                    <Button
                      component="a"
                      href={`/${locale}/admin/products/${product.id}`}
                      variant="subtle"
                      size="sm"
                      leftSection={<IconPencil size={14} />}
                    >
                      {t("edit")}
                    </Button>
                    <DeleteProductButton
                      productId={product.id}
                      productName={product.name}
                      size="sm"
                    />
                  </Group>
                </Group>
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}

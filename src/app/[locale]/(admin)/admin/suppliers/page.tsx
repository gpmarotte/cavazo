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

import { DeleteSupplierButton } from "@/components/admin/DeleteSupplierButton";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/roles";
import { getAdminSuppliers } from "@/lib/suppliers";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/suppliers">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminSuppliers") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminSuppliersPage() {
  await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const t = await getTranslations("AdminSuppliers");
  const suppliers = await getAdminSuppliers();

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
        </div>
        <Button
          component="a"
          href={`/${locale}/admin/suppliers/new`}
          radius="md"
        >
          {t("newSupplier")}
        </Button>
      </Group>

      {suppliers.length === 0 ? (
        <Text className={adminClasses.muted}>{t("empty")}</Text>
      ) : (
        <>
          <Box visibleFrom="sm">
            <TableScrollContainer minWidth={820}>
              <Table striped highlightOnHover>
                <TableThead>
                  <TableTr>
                    <TableTh>{t("colName")}</TableTh>
                    <TableTh>{t("colContact")}</TableTh>
                    <TableTh>{t("colPhone")}</TableTh>
                    <TableTh>{t("colOrders")}</TableTh>
                    <TableTh>{t("colStatus")}</TableTh>
                    <TableTh />
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {suppliers.map((supplier) => (
                    <TableTr key={supplier.id}>
                      <TableTd>
                        <Link
                          href={`/admin/suppliers/${supplier.id}`}
                          className={adminClasses.rowLink}
                        >
                          {supplier.name}
                        </Link>
                      </TableTd>
                      <TableTd>
                        {supplier.contactName ?? supplier.email ?? "—"}
                      </TableTd>
                      <TableTd>{supplier.phone ?? "—"}</TableTd>
                      <TableTd>{supplier.orderCount}</TableTd>
                      <TableTd>
                        <Badge
                          color={supplier.isActive ? "green" : "gray"}
                          variant="light"
                          tt="none"
                          className={
                            supplier.isActive
                              ? adminClasses.activeBadge
                              : undefined
                          }
                        >
                          {supplier.isActive ? t("active") : t("inactive")}
                        </Badge>
                      </TableTd>
                      <TableTd>
                        <Group gap="xs" justify="flex-end" wrap="nowrap">
                          <Button
                            component="a"
                            href={`/${locale}/admin/suppliers/${supplier.id}`}
                            variant="subtle"
                            size="xs"
                            leftSection={<IconPencil size={14} />}
                          >
                            {t("edit")}
                          </Button>
                          <DeleteSupplierButton
                            supplierId={supplier.id}
                            supplierName={supplier.name}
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
            {suppliers.map((supplier) => (
              <Box
                component="li"
                key={supplier.id}
                className={adminClasses.mobileRow}
              >
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div style={{ minWidth: 0 }}>
                    <Link
                      href={`/admin/suppliers/${supplier.id}`}
                      className={adminClasses.rowLink}
                    >
                      {supplier.name}
                    </Link>
                    <Text size="sm" className={adminClasses.muted} truncate>
                      {supplier.contactName ?? supplier.email ?? "—"}
                    </Text>
                  </div>
                  <Badge
                    color={supplier.isActive ? "green" : "gray"}
                    variant="light"
                    tt="none"
                    className={
                      supplier.isActive ? adminClasses.activeBadge : undefined
                    }
                  >
                    {supplier.isActive ? t("active") : t("inactive")}
                  </Badge>
                </Group>

                <Group justify="space-between" align="center" mt={8}>
                  <Text size="sm" className={adminClasses.muted}>
                    {t("ordersShort", { count: supplier.orderCount })}
                  </Text>
                  <Group gap={4} wrap="nowrap">
                    <Button
                      component="a"
                      href={`/${locale}/admin/suppliers/${supplier.id}`}
                      variant="subtle"
                      size="sm"
                      leftSection={<IconPencil size={14} />}
                    >
                      {t("edit")}
                    </Button>
                    <DeleteSupplierButton
                      supplierId={supplier.id}
                      supplierName={supplier.name}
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

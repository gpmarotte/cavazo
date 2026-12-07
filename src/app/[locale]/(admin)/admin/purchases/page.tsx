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
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { PURCHASE_STATUS_COLORS } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { getPurchaseOrders } from "@/lib/supplier-orders";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/purchases">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminPurchases") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminPurchasesPage() {
  await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const t = await getTranslations("AdminPurchases");
  const tStatus = await getTranslations("PurchaseStatus");
  const format = await getFormatter();
  const orders = await getPurchaseOrders();

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
        </div>
        <Button
          component="a"
          href={`/${locale}/admin/purchases/new`}
          radius="md"
        >
          {t("newPurchase")}
        </Button>
      </Group>

      {orders.length === 0 ? (
        <Text className={adminClasses.muted}>{t("empty")}</Text>
      ) : (
        <>
          <Box visibleFrom="sm">
            <TableScrollContainer minWidth={760}>
              <Table striped highlightOnHover>
                <TableThead>
                  <TableTr>
                    <TableTh>{t("colOrder")}</TableTh>
                    <TableTh>{t("colSupplier")}</TableTh>
                    <TableTh>{t("colItems")}</TableTh>
                    <TableTh>{t("colStatus")}</TableTh>
                    <TableTh>{t("colDate")}</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {orders.map((order) => (
                    <TableTr key={order.id}>
                      <TableTd>
                        <Link
                          href={`/admin/purchases/${order.id}`}
                          className={adminClasses.rowLink}
                        >
                          {t("orderNumber", {
                            number: order.id.slice(-6).toUpperCase(),
                          })}
                        </Link>
                      </TableTd>
                      <TableTd>{order.supplier.name}</TableTd>
                      <TableTd>{order.itemCount}</TableTd>
                      <TableTd>
                        <Badge
                          color={PURCHASE_STATUS_COLORS[order.status]}
                          variant="light"
                          tt="none"
                        >
                          {tStatus(order.status)}
                        </Badge>
                      </TableTd>
                      <TableTd>
                        {format.dateTime(order.createdAt, {
                          dateStyle: "medium",
                        })}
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
            {orders.map((order) => (
              <Box
                component="li"
                key={order.id}
                className={adminClasses.mobileRow}
              >
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div style={{ minWidth: 0 }}>
                    <Link
                      href={`/admin/purchases/${order.id}`}
                      className={adminClasses.rowLink}
                    >
                      {t("orderNumber", {
                        number: order.id.slice(-6).toUpperCase(),
                      })}
                    </Link>
                    <Text size="sm" className={adminClasses.muted} truncate>
                      {order.supplier.name}
                    </Text>
                  </div>
                  <Badge
                    color={PURCHASE_STATUS_COLORS[order.status]}
                    variant="light"
                    tt="none"
                  >
                    {tStatus(order.status)}
                  </Badge>
                </Group>

                <Group justify="space-between" align="center" mt={8}>
                  <Text size="sm" className={adminClasses.muted}>
                    {format.dateTime(order.createdAt, { dateStyle: "medium" })}
                  </Text>
                  <Text size="sm" fw={600}>
                    {t("itemsShort", { count: order.itemCount })}
                  </Text>
                </Group>
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}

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
import type { OrderStatus } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { formatPrice, ORDER_STATUS_COLORS } from "@/lib/format";
import { getAllOrders } from "@/lib/orders";
import { requireRole } from "@/lib/roles";
import { getStoreCurrency } from "@/lib/store";

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "FULFILLED",
  "CANCELLED",
];

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/orders">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminOrders") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOrdersPage(
  props: PageProps<"/[locale]/admin/orders">
) {
  await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const currency = await getStoreCurrency();
  const t = await getTranslations("AdminOrders");
  const tOrders = await getTranslations("Orders");
  const tStatus = await getTranslations("OrderStatus");
  const format = await getFormatter();
  const orders = await getAllOrders();

  const params = await props.searchParams;
  const requestedStatus = first(params.status);
  const statusFilter = ORDER_STATUSES.find(
    (status) => status === requestedStatus
  );

  const filtered = statusFilter
    ? orders.filter((order) => order.status === statusFilter)
    : orders;

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
        </div>
        <Button
          component="a"
          href={`/${locale}/admin/orders/new`}
          radius="md"
        >
          {t("newOrder")}
        </Button>
      </Group>

      {statusFilter ? (
        <Group gap="xs">
          <Badge variant="light" color="wine" tt="none" radius="sm" size="lg">
            {t("filterStatus", { status: tStatus(statusFilter) })}
          </Badge>
          <Button
            component="a"
            href={`/${locale}/admin/orders`}
            variant="subtle"
            size="compact-sm"
          >
            {t("clearFilter")}
          </Button>
        </Group>
      ) : null}

      {orders.length === 0 ? (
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
                    <TableTh>{t("colOrder")}</TableTh>
                    <TableTh>{t("colCustomer")}</TableTh>
                    <TableTh>{t("colItems")}</TableTh>
                    <TableTh>{t("colTotal")}</TableTh>
                    <TableTh>{t("colStatus")}</TableTh>
                    <TableTh>{t("colDate")}</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {filtered.map((order) => (
                    <TableTr key={order.id}>
                      <TableTd>
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className={adminClasses.rowLink}
                        >
                          {tOrders("orderNumber", {
                            id: order.id.slice(-6).toUpperCase(),
                          })}
                        </Link>
                      </TableTd>
                      <TableTd>{order.user.email}</TableTd>
                      <TableTd>{order.itemCount}</TableTd>
                      <TableTd>
                        {formatPrice(order.total, locale, currency)}
                      </TableTd>
                      <TableTd>
                        <Badge
                          color={ORDER_STATUS_COLORS[order.status]}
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
            {filtered.map((order) => (
              <Box component="li" key={order.id} className={adminClasses.mobileRow}>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className={adminClasses.rowLink}
                  >
                    {tOrders("orderNumber", {
                      id: order.id.slice(-6).toUpperCase(),
                    })}
                  </Link>
                  <Badge
                    color={ORDER_STATUS_COLORS[order.status]}
                    variant="light"
                    tt="none"
                  >
                    {tStatus(order.status)}
                  </Badge>
                </Group>
                <Text size="sm" className={adminClasses.muted} truncate>
                  {order.user.email}
                </Text>
                <Group justify="space-between" align="center" mt={8}>
                  <Text size="sm" className={adminClasses.muted}>
                    {format.dateTime(order.createdAt, { dateStyle: "medium" })}
                  </Text>
                  <Text size="sm" fw={600}>
                    {t("itemsShort", { count: order.itemCount })} ·{" "}
                    {formatPrice(order.total, locale, currency)}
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

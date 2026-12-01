import {
  Badge,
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

import { Link } from "@/i18n/navigation";
import { formatPrice, ORDER_STATUS_COLORS } from "@/lib/format";
import { getAllOrders } from "@/lib/orders";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/orders">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminOrders") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminOrdersPage() {
  await requireRole("ADMIN");
  const orders = await getAllOrders();
  const locale = await getLocale();
  const t = await getTranslations("AdminOrders");
  const tOrders = await getTranslations("Orders");
  const tStatus = await getTranslations("OrderStatus");
  const format = await getFormatter();

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>

      {orders.length === 0 ? (
        <Text c="dimmed">{t("empty")}</Text>
      ) : (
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
              {orders.map((order) => (
                <TableTr key={order.id}>
                  <TableTd>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      <Text component="span" fw={600}>
                        {tOrders("orderNumber", { id: order.id.slice(-6).toUpperCase() })}
                      </Text>
                    </Link>
                  </TableTd>
                  <TableTd>{order.user.email}</TableTd>
                  <TableTd>{order.itemCount}</TableTd>
                  <TableTd>{formatPrice(order.total, locale)}</TableTd>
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
                    {format.dateTime(order.createdAt, { dateStyle: "medium" })}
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

import { notFound } from "next/navigation";
import {
  Badge,
  Button,
  Divider,
  Group,
  Paper,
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
import { IconDownload, IconPencil } from "@tabler/icons-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { DeletePurchaseOrderButton } from "@/components/admin/DeletePurchaseOrderButton";
import { PurchaseOrderStatusControl } from "@/components/admin/PurchaseOrderStatusControl";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { PURCHASE_STATUS_COLORS } from "@/lib/format";
import { requireRole } from "@/lib/roles";
import { getPurchaseOrder } from "@/lib/supplier-orders";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/purchases/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminPurchase") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function PurchaseOrderDetailPage(
  props: PageProps<"/[locale]/admin/purchases/[id]">
) {
  await requireRole("STORE_ADMIN");
  const { id } = await props.params;
  const order = await getPurchaseOrder(id);

  if (!order) {
    notFound();
  }

  const locale = await getLocale();
  const t = await getTranslations("AdminPurchase");
  const tStatus = await getTranslations("PurchaseStatus");
  const format = await getFormatter();
  const number = order.id.slice(-6).toUpperCase();

  const date = (value: Date | null) =>
    value
      ? format.dateTime(value, { dateStyle: "medium" })
      : t("notSet");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Link href="/admin/purchases" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" className={adminClasses.muted}>
            {t("backToPurchases")}
          </Text>
        </Link>

        <Group justify="space-between" align="center" wrap="wrap" gap="md" mt={12}>
          <Group gap="xs">
            <Title order={1}>{t("orderNumber", { number })}</Title>
            <Badge
              color={PURCHASE_STATUS_COLORS[order.status]}
              variant="light"
              tt="none"
            >
              {tStatus(order.status)}
            </Badge>
          </Group>

          <Button
            component="a"
            href={`/api/purchases/${order.id}/pdf?locale=${locale}`}
            variant="default"
            radius="md"
            leftSection={<IconDownload size={16} />}
          >
            {t("downloadPdf")}
          </Button>
        </Group>

        <Text className={adminClasses.muted} size="sm" mt={4}>
          {t("supplierLine", {
            supplier: order.supplier.name,
            date: date(order.createdAt),
          })}
        </Text>
      </div>

      <Paper withBorder p="md" radius="md">
        <Stack gap="sm">
          <Group justify="space-between" wrap="wrap">
            <Text size="sm" className={adminClasses.muted}>
              {t("supplier")}
            </Text>
            <Text size="sm" fw={600}>
              {order.supplier.name}
            </Text>
          </Group>
          {order.reference ? (
            <Group justify="space-between" wrap="wrap">
              <Text size="sm" className={adminClasses.muted}>
                {t("reference")}
              </Text>
              <Text size="sm">{order.reference}</Text>
            </Group>
          ) : null}
          <Group justify="space-between" wrap="wrap">
            <Text size="sm" className={adminClasses.muted}>
              {t("expectedAt")}
            </Text>
            <Text size="sm">{date(order.expectedAt)}</Text>
          </Group>
          <Group justify="space-between" wrap="wrap">
            <Text size="sm" className={adminClasses.muted}>
              {t("orderedAt")}
            </Text>
            <Text size="sm">{date(order.orderedAt)}</Text>
          </Group>
          <Group justify="space-between" wrap="wrap">
            <Text size="sm" className={adminClasses.muted}>
              {t("receivedAt")}
            </Text>
            <Text size="sm">{date(order.receivedAt)}</Text>
          </Group>
          {order.notes ? (
            <>
              <Divider />
              <div>
                <Text size="sm" className={adminClasses.muted} mb={4}>
                  {t("notes")}
                </Text>
                <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                  {order.notes}
                </Text>
              </div>
            </>
          ) : null}
        </Stack>
      </Paper>

      <TableScrollContainer minWidth={560}>
        <Table>
          <TableThead>
            <TableTr>
              <TableTh>{t("colProduct")}</TableTh>
              <TableTh>{t("colQty")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {order.items.map((item, index) => (
              <TableTr key={item.productId ?? `${item.name}-${index}`}>
                <TableTd>{item.name}</TableTd>
                <TableTd>{item.qty}</TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableScrollContainer>

      <div>
        <Text size="sm" className={adminClasses.muted} mb="xs">
          {t("statusHeading")}
        </Text>
        <PurchaseOrderStatusControl orderId={order.id} status={order.status} />
      </div>

      {order.status === "DRAFT" ? (
        <Paper withBorder p="md" radius="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="md">
            <div>
              <Title order={2} size="h5">
                {t("draftActionsTitle")}
              </Title>
              <Text size="sm" className={adminClasses.muted}>
                {t("draftActionsDescription")}
              </Text>
            </div>
            <Group gap="sm">
              <Button
                component="a"
                href={`/${locale}/admin/purchases/${order.id}/edit`}
                variant="default"
                radius="md"
                leftSection={<IconPencil size={14} />}
              >
                {t("editDraft")}
              </Button>
              <DeletePurchaseOrderButton
                orderId={order.id}
                orderNumber={number}
              />
            </Group>
          </Group>
        </Paper>
      ) : null}
    </Stack>
  );
}

import "server-only";

import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { getFormatter, getTranslations } from "next-intl/server";

import { formatCents, formatPrice, priceToCents } from "@/lib/format";
import type { AdminOrderSummary, OrderCustomer } from "@/lib/orders";

const ACCENT = "#7b1e3a";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1f1f1f",
    paddingTop: 40,
    paddingBottom: 44,
    paddingHorizontal: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 2,
    borderBottomColor: ACCENT,
    paddingBottom: 12,
    marginBottom: 16,
  },
  brand: { fontFamily: "Helvetica-Bold", fontSize: 18 },
  documentTitle: { fontSize: 11, color: "#666", marginTop: 3 },
  headerRight: { textAlign: "right" },
  orderNumber: { fontFamily: "Helvetica-Bold", fontSize: 14 },
  status: { fontSize: 9, color: ACCENT, marginTop: 3 },
  disclaimer: {
    borderWidth: 1,
    borderColor: ACCENT,
    backgroundColor: "#faf3f5",
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 18,
  },
  disclaimerText: {
    color: ACCENT,
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    textAlign: "center",
  },
  section: { marginBottom: 18 },
  label: {
    fontSize: 8,
    color: "#888",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  customerName: { fontFamily: "Helvetica-Bold", fontSize: 12 },
  muted: { color: "#555", marginTop: 2 },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 8 },
  metaItem: { width: "50%", marginBottom: 8, paddingRight: 10 },
  metaLabel: { fontSize: 8, color: "#888", marginBottom: 2 },
  metaValue: { fontSize: 10 },
  blockValue: { fontSize: 10, lineHeight: 1.4 },
  table: {
    borderTopWidth: 1,
    borderTopColor: "#ddd",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingVertical: 7,
    paddingHorizontal: 4,
  },
  tableHead: {
    backgroundColor: "#f6f2f3",
    borderBottomColor: "#ddd",
  },
  headText: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  colProduct: { flex: 1, paddingRight: 10 },
  colQty: { width: 44, textAlign: "right" },
  colPrice: { width: 90, textAlign: "right" },
  colTotal: { width: 90, textAlign: "right" },
  totals: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
  },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 11, marginRight: 18 },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 14 },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#999",
    textAlign: "center",
  },
});

function customerMetaRows(customer: OrderCustomer, t: (key: string) => string) {
  return [
    { label: t("phone"), value: customer.phone },
    { label: t("whatsapp"), value: customer.whatsappUrl },
    { label: t("website"), value: customer.website },
    { label: t("taxId"), value: customer.taxId },
    { label: t("country"), value: customer.country },
    { label: t("address"), value: customer.address },
    { label: t("paymentTerms"), value: customer.paymentTerms },
    { label: t("notes"), value: customer.notes },
  ].filter((row): row is { label: string; value: string } =>
    Boolean(row.value)
  );
}

/**
 * Builds the customer-facing delivery note (Remito). It is explicitly marked
 * as not an official invoice and includes the full customer profile.
 */
export async function renderDeliveryNotePdf({
  order,
  brandName,
  currency,
  locale,
}: {
  order: AdminOrderSummary;
  brandName: string;
  currency: string;
  locale: string;
}): Promise<Buffer> {
  const t = await getTranslations({ locale, namespace: "DeliveryNotePdf" });
  const tStatus = await getTranslations({ locale, namespace: "OrderStatus" });
  const format = await getFormatter({ locale });
  const number = order.id.slice(-6).toUpperCase();
  const date = format.dateTime(order.createdAt, { dateStyle: "medium" });
  const customer = order.user;
  const metaRows = customerMetaRows(customer, t);

  return renderToBuffer(
    <Document
      title={`${t("title")} ${number}`}
      author={brandName}
      language={locale}
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{brandName}</Text>
            <Text style={styles.documentTitle}>{t("title")}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.orderNumber}>
              {t("orderNumber", { number })}
            </Text>
            <Text style={styles.status}>{tStatus(order.status)}</Text>
            <Text style={styles.status}>{t("date", { date })}</Text>
          </View>
        </View>

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>{t("disclaimer")}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t("customer")}</Text>
          <Text style={styles.customerName}>
            {customer.name || t("noName")}
          </Text>
          <Text style={styles.muted}>{customer.email}</Text>
          {metaRows.length > 0 ? (
            <View style={styles.metaGrid}>
              {metaRows.map((row) => (
                <View key={row.label} style={styles.metaItem}>
                  <Text style={styles.metaLabel}>{row.label}</Text>
                  <Text style={styles.blockValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]} fixed>
            <Text style={[styles.colProduct, styles.headText]}>
              {t("product")}
            </Text>
            <Text style={[styles.colQty, styles.headText]}>{t("qty")}</Text>
            <Text style={[styles.colPrice, styles.headText]}>
              {t("unitPrice")}
            </Text>
            <Text style={[styles.colTotal, styles.headText]}>
              {t("lineTotal")}
            </Text>
          </View>
          {order.items.map((item, index) => (
            <View
              key={`${item.productId}-${index}`}
              style={styles.tableRow}
              wrap={false}
            >
              <Text style={styles.colProduct}>{item.name}</Text>
              <Text style={styles.colQty}>{item.qty}</Text>
              <Text style={styles.colPrice}>
                {formatPrice(item.unitPrice, locale, currency)}
              </Text>
              <Text style={styles.colTotal}>
                {formatCents(
                  priceToCents(item.unitPrice) * item.qty,
                  locale,
                  currency
                )}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <Text style={styles.totalLabel}>{t("total")}</Text>
          <Text style={styles.totalValue}>
            {formatPrice(order.total, locale, currency)}
          </Text>
        </View>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            t("footer", { number, page: pageNumber, pages: totalPages })
          }
        />
      </Page>
    </Document>
  );
}

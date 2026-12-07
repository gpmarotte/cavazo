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

import type { SupplierOrderSummary } from "@/lib/supplier-orders";

export type PurchaseOrderPdfSupplier = {
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
};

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
    marginBottom: 22,
  },
  brand: { fontFamily: "Helvetica-Bold", fontSize: 18 },
  documentTitle: { fontSize: 11, color: "#666", marginTop: 3 },
  headerRight: { textAlign: "right" },
  orderNumber: { fontFamily: "Helvetica-Bold", fontSize: 14 },
  status: { fontSize: 9, color: ACCENT, marginTop: 3 },
  section: { marginBottom: 18 },
  label: {
    fontSize: 8,
    color: "#888",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  supplierName: { fontFamily: "Helvetica-Bold", fontSize: 12 },
  muted: { color: "#555", marginTop: 2 },
  metaGrid: { flexDirection: "row", flexWrap: "wrap" },
  metaItem: { width: "50%", marginBottom: 10 },
  metaLabel: { fontSize: 8, color: "#888", marginBottom: 2 },
  metaValue: { fontSize: 10 },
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
  colQty: { width: 60, textAlign: "right" },
  notes: {
    marginTop: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  notesText: { fontSize: 10, color: "#333", lineHeight: 1.4 },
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

/**
 * Builds the purchase-order PDF. Quantity-only by design: no prices or totals.
 */
export async function renderPurchaseOrderPdf({
  order,
  supplier,
  brandName,
  locale,
}: {
  order: SupplierOrderSummary;
  supplier: PurchaseOrderPdfSupplier;
  brandName: string;
  locale: string;
}): Promise<Buffer> {
  const t = await getTranslations({ locale, namespace: "PurchasePdf" });
  const tStatus = await getTranslations({ locale, namespace: "PurchaseStatus" });
  const format = await getFormatter({ locale });
  const number = order.id.slice(-6).toUpperCase();

  const date = (value: Date | null) =>
    value ? format.dateTime(value, { dateStyle: "medium" }) : t("notSet");

  const contactLines = [
    supplier.contactName,
    supplier.email,
    supplier.phone,
    supplier.address,
  ].filter((line): line is string => Boolean(line));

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
            <Text style={styles.orderNumber}>{t("orderNumber", { number })}</Text>
            <Text style={styles.status}>{tStatus(order.status)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t("supplier")}</Text>
          <Text style={styles.supplierName}>{supplier.name}</Text>
          {contactLines.map((line) => (
            <Text key={line} style={styles.muted}>
              {line}
            </Text>
          ))}
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t("reference")}</Text>
            <Text style={styles.metaValue}>
              {order.reference || t("notSet")}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t("created")}</Text>
            <Text style={styles.metaValue}>{date(order.createdAt)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t("expected")}</Text>
            <Text style={styles.metaValue}>{date(order.expectedAt)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t("ordered")}</Text>
            <Text style={styles.metaValue}>{date(order.orderedAt)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{t("received")}</Text>
            <Text style={styles.metaValue}>{date(order.receivedAt)}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]} fixed>
            <Text style={[styles.colProduct, styles.headText]}>
              {t("product")}
            </Text>
            <Text style={[styles.colQty, styles.headText]}>{t("qty")}</Text>
          </View>
          {order.items.map((item, index) => (
            <View
              key={item.productId ?? `${item.name}-${index}`}
              style={styles.tableRow}
              wrap={false}
            >
              <Text style={styles.colProduct}>{item.name}</Text>
              <Text style={styles.colQty}>{item.qty}</Text>
            </View>
          ))}
        </View>

        {order.notes ? (
          <View style={styles.notes}>
            <Text style={styles.label}>{t("notes")}</Text>
            <Text style={styles.notesText}>{order.notes}</Text>
          </View>
        ) : null}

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

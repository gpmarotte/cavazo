import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { renderPurchaseOrderPdf } from "@/lib/pdf/purchase-order-pdf";
import { getBrandName, getCurrentStore } from "@/lib/store";
import { getPurchaseOrder } from "@/lib/supplier-orders";
import { getAdminSupplier } from "@/lib/suppliers";

/**
 * Purchase-order PDF export. Lives under `/api` (outside the locale proxy), so
 * it verifies the session and role against the database itself and returns
 * 401/403 instead of redirecting.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const store = await getCurrentStore();
  if (user.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await getPurchaseOrder(id);
  if (!order) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const requested = new URL(request.url).searchParams.get("locale");
  const locale = routing.locales.includes(requested as "en" | "es")
    ? (requested as "en" | "es")
    : routing.defaultLocale;

  const [supplier, brandName] = await Promise.all([
    getAdminSupplier(order.supplier.id),
    getBrandName(),
  ]);

  const buffer = await renderPurchaseOrderPdf({
    order,
    supplier: {
      name: supplier?.name ?? order.supplier.name,
      contactName: supplier?.contactName ?? null,
      email: supplier?.email ?? null,
      phone: supplier?.phone ?? null,
      address: supplier?.address ?? null,
    },
    brandName,
    locale,
  });

  const number = order.id.slice(-6).toUpperCase();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="purchase-order-${number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

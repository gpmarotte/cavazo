import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForDeliveryNote } from "@/lib/orders";
import { renderDeliveryNotePdf } from "@/lib/pdf/delivery-note-pdf";
import { getBrandName, getCurrentStore, getStoreCurrency } from "@/lib/store";

/**
 * Delivery note PDF export. Admins can download any order in their store;
 * customers can download only their own orders. Lives under `/api` (outside the
 * locale proxy), so it verifies the session and role against the database.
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
  if (!store || user.storeId !== store.id) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const isAdmin = user.role === "STORE_ADMIN";
  if (!isAdmin && user.role !== "CUSTOMER") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await getOrderForDeliveryNote(id, isAdmin ? undefined : user.id);
  if (!order) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const requested = new URL(request.url).searchParams.get("locale");
  const locale = routing.locales.includes(requested as "en" | "es")
    ? (requested as "en" | "es")
    : routing.defaultLocale;

  const [brandName, currency] = await Promise.all([
    getBrandName(),
    getStoreCurrency(),
  ]);

  const buffer = await renderDeliveryNotePdf({
    order,
    brandName,
    currency,
    locale,
  });

  const number = order.id.slice(-6).toUpperCase();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="delivery-note-${number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

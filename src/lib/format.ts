import type { OrderStatus } from "@/generated/prisma/enums";

/**
 * Small presentational helpers shared by the storefront components.
 */

/**
 * Mantine `Badge` color for each order status.
 */
export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "yellow",
  CONFIRMED: "blue",
  FULFILLED: "green",
  CANCELLED: "red",
};

/**
 * Formats a price stored as a decimal string (e.g. "18.5") as a USD amount in
 * the given locale (e.g. "$18.50" for `en`).
 */
export function formatPrice(price: string, locale: string): string {
  const n = Number(price);
  if (!Number.isFinite(n)) {
    return price;
  }
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(n);
}

/**
 * Reads a single attribute as a display string (e.g. vintage → "2021",
 * varietal → "Malbec"). Returns `null` when absent or not scalar.
 */
export function getAttributeString(
  attributes: Record<string, unknown> | null,
  key: string
): string | null {
  const value = attributes?.[key];
  if (value == null || value === "") {
    return null;
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }
  return null;
}

/**
 * Renders a single attribute value as a display string.
 */
export function formatAttributeValue(value: unknown): string {
  if (typeof value === "string") {
    // Seeded JSON columns sometimes store arrays as encoded strings
    // (e.g. botanicals: "[\"juniper\",\"coriander\"]"). Normalize those
    // instead of printing raw JSON to shoppers.
    const trimmed = value.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        return formatAttributeValue(JSON.parse(trimmed));
      } catch {
        return value;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => formatAttributeValue(entry)).join(", ");
  }
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

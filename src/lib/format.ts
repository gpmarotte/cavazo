import type {
  OrderStatus,
  SupplierOrderStatus,
} from "@/generated/prisma/enums";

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

/** Mantine `Badge` color for each supplier purchase-order status. */
export const PURCHASE_STATUS_COLORS: Record<SupplierOrderStatus, string> = {
  DRAFT: "gray",
  ORDERED: "blue",
  RECEIVED: "green",
  CANCELLED: "red",
};

/** Currency used when a store has not configured one. */
export const DEFAULT_CURRENCY = "USD";

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

/**
 * Normalizes a stored/settings currency into a valid ISO 4217 code, falling
 * back to USD. Keeps `Intl.NumberFormat` from throwing on bad input.
 */
export function normalizeCurrency(currency?: string | null): string {
  const code = currency?.trim().toUpperCase();
  return code && CURRENCY_PATTERN.test(code) ? code : DEFAULT_CURRENCY;
}

/**
 * Converts a decimal price string (or number) into integer cents. All money
 * math in the UI goes through cents to avoid floating-point drift.
 */
export function priceToCents(price: string | number): number {
  const n = typeof price === "number" ? price : Number(price);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/**
 * Formats a price stored as a decimal string (e.g. "18.5") using the store's
 * currency and the given locale (e.g. "$18.50" for `en` + USD).
 */
export function formatPrice(
  price: string,
  locale: string,
  currency: string = DEFAULT_CURRENCY
): string {
  const n = Number(price);
  if (!Number.isFinite(n)) {
    return price;
  }
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: normalizeCurrency(currency),
  }).format(n);
}

/**
 * Formats an integer amount of cents with the store's currency.
 */
export function formatCents(
  cents: number,
  locale: string,
  currency: string = DEFAULT_CURRENCY
): string {
  return formatPrice((Math.round(cents) / 100).toFixed(2), locale, currency);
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

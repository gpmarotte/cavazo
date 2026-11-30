import type { OrderStatus } from "@/generated/prisma/enums";

/**
 * Small presentational helpers shared by the storefront components.
 */

/**
 * Human-readable labels for each order status.
 */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
};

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
 * Formats a price stored as a decimal string (e.g. "18.5") as "$18.50".
 */
export function formatPrice(price: string): string {
  const n = Number(price);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : `$${price}`;
}

/**
 * Turns a product's `attributes` object into a short, human-readable summary
 * (e.g. wine → "2021 · Malbec", gin → "juniper, coriander, citrus").
 * Returns `null` when there is nothing to show.
 */
export function attributesSummary(
  attributes: Record<string, unknown> | null
): string | null {
  if (!attributes) {
    return null;
  }

  const parts: string[] = [];
  for (const value of Object.values(attributes)) {
    if (value == null || value === "") {
      continue;
    }
    if (Array.isArray(value)) {
      parts.push(value.map(String).join(", "));
    } else if (typeof value === "object") {
      continue; // skip nested objects in the short summary
    } else {
      parts.push(String(value));
    }
  }

  return parts.length ? parts.join(" · ") : null;
}

/**
 * Renders a single attribute value as a display string.
 */
export function formatAttributeValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * Per-category product attributes.
 *
 * Categories carry category-specific data in `Product.attributes` (JSON). This
 * module defines, per category slug, which fields the admin form should show
 * for that category. Sub-categories inherit their nearest ancestor's schema
 * (e.g. `tinto`/`blanco`/`rosado` inherit `vinos`).
 *
 * The schemas are code-defined for now. An admin-editable category schema is a
 * future enhancement; today categories are created by the seed script.
 */

export type AttributeFieldType = "text" | "select";

export type AttributeField = {
  /** JSON key stored under `Product.attributes`. */
  name: string;
  /** Human label shown in the form. */
  label: string;
  type: AttributeFieldType;
  /** For `select` fields: the allowed options. */
  options?: string[];
  placeholder?: string;
};

/**
 * Attribute schema keyed by top-level category slug.
 */
const SCHEMAS: Record<string, AttributeField[]> = {
  vinos: [
    { name: "vintage", label: "Vintage", type: "text", placeholder: "e.g. 2021" },
    {
      name: "varietal",
      label: "Varietal",
      type: "text",
      placeholder: "e.g. Malbec, Tempranillo",
    },
    {
      name: "aging",
      label: "Aging",
      type: "text",
      placeholder: "e.g. 12 months in oak",
    },
  ],
  espumantes: [
    {
      name: "method",
      label: "Method",
      type: "select",
      options: ["Traditional method", "Charmat method"],
    },
    {
      name: "dosage",
      label: "Dosage",
      type: "select",
      options: ["Brut Nature", "Extra Brut", "Brut", "Demi-Sec"],
    },
    { name: "varietal", label: "Varietal", type: "text" },
  ],
  gins: [
    {
      name: "botanicals",
      label: "Botanicals",
      type: "text",
      placeholder: "e.g. juniper, coriander, citrus",
    },
    {
      name: "distillation",
      label: "Distillation",
      type: "text",
      placeholder: "e.g. London dry",
    },
  ],
};

/**
 * Every attribute key across all schemas. Used to initialize the form's
 * `attributes` object so that every possible path is registered.
 */
export const ALL_ATTRIBUTE_NAMES: string[] = Object.values(SCHEMAS)
  .flat()
  .map((field) => field.name)
  .filter((name, index, all) => all.indexOf(name) === index);

/**
 * Resolves the attribute fields for a category, walking up the parent chain
 * until a schema is found. `parentBySlug` maps a category's slug to its
 * parent's slug (or `null` for top-level categories).
 */
export function getAttributeFields(
  categorySlug: string,
  parentBySlug: Map<string, string | null>
): AttributeField[] {
  let slug: string | null = categorySlug;
  while (slug) {
    const schema = SCHEMAS[slug];
    if (schema) {
      return schema;
    }
    slug = parentBySlug.get(slug) ?? null;
  }
  return [];
}

/**
 * A fresh attributes object with every known key set to an empty string, so
 * the form registers all possible paths up front.
 */
export function emptyAttributes(): Record<string, string> {
  return Object.fromEntries(ALL_ATTRIBUTE_NAMES.map((name) => [name, ""]));
}

/**
 * Converts a stored `Product.attributes` JSON object into the string map the
 * form expects. Numbers/arrays/objects are coerced to strings (unknown keys are
 * preserved so nothing is silently dropped on edit).
 */
export function attributesToFormValues(
  value: Record<string, unknown> | null
): Record<string, string> {
  const base = emptyAttributes();
  if (!value) {
    return base;
  }
  for (const [key, v] of Object.entries(value)) {
    if (v == null) {
      continue;
    }
    base[key] =
      typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  return base;
}

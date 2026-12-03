/**
 * Category attribute helpers.
 *
 * Attribute schemas live in the `CategoryAttribute` table and are edited from
 * the admin category form. This module holds the pure, shared pieces: the
 * serializable field type, schema lookup with parent inheritance, and the
 * conversions between stored JSON and form values.
 *
 * A category without its own fields inherits the nearest ancestor's schema
 * (e.g. `tinto` / `blanco` / `rosado` inherit `vinos`).
 */

export type AttributeFieldType = "TEXT" | "SELECT";

export type AttributeField = {
  /** Persisted row id; absent for drafts in the admin form. */
  id?: string;
  /**
   * JSON key stored under `Product.attributes`. Also the translation key for
   * the field label (`Attributes.<name>`) and its placeholder
   * (`Attributes.<name>Placeholder`) when one exists.
   */
  name: string;
  type: AttributeFieldType;
  /** Allowed values for SELECT fields; empty for TEXT fields. */
  options: string[];
  placeholder: string | null;
  /** Display order within the category's list. */
  position: number;
};

/** A persisted attribute row, including the category it belongs to. */
export type CategoryAttributeRow = AttributeField & {
  categoryId: string;
};

/** Attribute definitions keyed by category id (own fields only). */
export type AttributeSchemaMap = Record<string, AttributeField[]>;

function sortFields(fields: AttributeField[]): AttributeField[] {
  return [...fields].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name)
  );
}

/** Fields defined directly on a category, in display order. */
export function getOwnAttributeFields(
  categoryId: string,
  schemas: AttributeSchemaMap
): AttributeField[] {
  return sortFields(schemas[categoryId] ?? []);
}

/**
 * Resolves the attribute fields for a category, walking up the parent chain
 * until a category with its own fields is found. `parentById` maps a category
 * id to its parent id (or `null` for top-level categories).
 */
export function getAttributeFields(
  categoryId: string,
  parentById: Map<string, string | null>,
  schemas: AttributeSchemaMap
): AttributeField[] {
  let id: string | null = categoryId;
  const seen = new Set<string>();

  while (id && !seen.has(id)) {
    seen.add(id);
    const own = getOwnAttributeFields(id, schemas);
    if (own.length > 0) {
      return own;
    }
    id = parentById.get(id) ?? null;
  }

  return [];
}

/** Groups persisted rows into the per-category map the forms consume. */
export function buildAttributeSchemaMap(
  rows: CategoryAttributeRow[]
): AttributeSchemaMap {
  const map: AttributeSchemaMap = {};
  for (const { categoryId, ...field } of rows) {
    (map[categoryId] ??= []).push(field);
  }
  return map;
}

/** Every attribute name across all schemas, for registering form paths. */
export function collectAttributeNames(schemas: AttributeSchemaMap): string[] {
  return [
    ...new Set(
      Object.values(schemas)
        .flat()
        .map((field) => field.name)
    ),
  ];
}

/** A fresh attributes object with every known key set to an empty string. */
export function emptyAttributes(names: string[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, ""]));
}

/**
 * Converts a stored `Product.attributes` JSON object into the string map the
 * form expects. Numbers/arrays/objects are coerced to strings (unknown keys are
 * preserved so nothing is silently dropped on edit).
 */
export function attributesToFormValues(
  value: Record<string, unknown> | null,
  names: string[]
): Record<string, string> {
  const base = emptyAttributes(names);
  if (!value) {
    return base;
  }
  for (const [key, v] of Object.entries(value)) {
    if (v == null) {
      continue;
    }
    base[key] = typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  return base;
}

/**
 * Display fallback for attribute keys that have no translation (e.g. a field an
 * admin just created): `grape_variety` → `Grape variety`.
 */
export function humanizeAttributeName(name: string): string {
  const words = name.replace(/[_-]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

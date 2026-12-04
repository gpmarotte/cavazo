type Messages = Record<string, unknown>;

function isPlainObject(value: unknown): value is Messages {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(base: Messages, overrides: Messages): Messages {
  const result: Messages = { ...base };

  for (const [key, value] of Object.entries(overrides)) {
    if (isPlainObject(value) && isPlainObject(base[key])) {
      result[key] = deepMerge(base[key] as Messages, value);
    } else if (typeof value === "string") {
      // Blank overrides fall back to the base catalogue.
      if (value.trim().length > 0) {
        result[key] = value;
      }
    } else if (value !== null && value !== undefined) {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Reads a single store text override, or `null` when unset/blank. Used where a
 * server component needs the overridden copy (the homepage hero) without
 * touching the shared i18n request config.
 */
export function getTextOverride(
  overrides: unknown,
  locale: string,
  namespace: string,
  key: string
): string | null {
  if (!isPlainObject(overrides)) {
    return null;
  }
  const localeOverrides = overrides[locale];
  if (!isPlainObject(localeOverrides)) {
    return null;
  }
  const namespaceOverrides = localeOverrides[namespace];
  if (!isPlainObject(namespaceOverrides)) {
    return null;
  }
  const value = namespaceOverrides[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

/**
 * Applies a store's per-locale `textOverrides` JSON over the base message
 * catalogue. Unknown keys are kept (they are simply unused) and blank strings
 * are ignored.
 */
export function applyTextOverrides<T>(
  base: T,
  overrides: unknown,
  locale: string
): T {
  if (!isPlainObject(overrides) || !isPlainObject(base)) {
    return base;
  }
  const localeOverrides = overrides[locale];
  if (!isPlainObject(localeOverrides)) {
    return base;
  }
  return deepMerge(base, localeOverrides) as T;
}

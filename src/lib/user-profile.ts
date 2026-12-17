/**
 * Shared shape and length limits for the optional profile fields mirrored from
 * Supplier. Client forms and server actions both use these so validation stays
 * in sync.
 */
export type UserProfileFields = {
  phone: string;
  whatsappUrl: string;
  taxId: string;
  address: string;
  country: string;
  website: string;
  paymentTerms: string;
  notes: string;
};

export const EMPTY_USER_PROFILE_FIELDS: UserProfileFields = {
  phone: "",
  whatsappUrl: "",
  taxId: "",
  address: "",
  country: "",
  website: "",
  paymentTerms: "",
  notes: "",
};

export const USER_PROFILE_MAX_LENGTHS = {
  phone: 50,
  url: 500,
  taxId: 50,
  address: 200,
  country: 100,
  paymentTerms: 200,
  notes: 2000,
} as const;

export type UserProfileValidationError = "textTooLong" | "invalidUrl";

/**
 * Validates one optional profile field. Returns an `Errors` translation key or
 * `null` when the value is acceptable.
 */
export function validateUserProfileField(
  field: keyof UserProfileFields,
  value: string
): UserProfileValidationError | null {
  const trimmed = value.trim();
  if (field === "whatsappUrl" || field === "website") {
    return isHttpUrl(trimmed) ? null : "invalidUrl";
  }
  const limits = USER_PROFILE_MAX_LENGTHS;
  const max =
    field === "phone"
      ? limits.phone
      : field === "taxId"
        ? limits.taxId
        : field === "address"
          ? limits.address
          : field === "country"
            ? limits.country
            : field === "paymentTerms"
              ? limits.paymentTerms
              : limits.notes;
  return trimmed.length > max ? "textTooLong" : null;
}

export function isHttpUrl(value: string): boolean {
  const raw = value.trim();
  if (!raw) {
    return true;
  }
  if (raw.length > USER_PROFILE_MAX_LENGTHS.url) {
    return false;
  }
  try {
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
    );
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "./auth";
import { prisma } from "./prisma";
import { getCurrentStore, isStoreActive } from "./store";

/**
 * Supplier mutations. Like the product actions, every entry point re-verifies
 * the caller against the database and scopes writes to the request's store.
 */

export type SupplierInput = {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  whatsappUrl: string;
  isActive: boolean;
  taxId: string;
  address: string;
  country: string;
  website: string;
  paymentTerms: string;
  notes: string;
};

export type SupplierActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_CONTACT_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_PHONE_LENGTH = 50;
const MAX_URL_LENGTH = 500;
const MAX_TAX_ID_LENGTH = 50;
const MAX_ADDRESS_LENGTH = 200;
const MAX_COUNTRY_LENGTH = 100;
const MAX_PAYMENT_TERMS_LENGTH = 200;
const MAX_NOTES_LENGTH = 2000;

function nullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Normalizes an optional link: empty becomes `null`, a bare domain gets an
 * `https://` prefix, and anything that is not an absolute http(s) URL returns
 * `undefined` so the caller can report a field error.
 */
function normalizeUrl(value: string): string | null | undefined {
  const raw = value.trim();
  if (!raw) {
    return null;
  }
  if (raw.length > MAX_URL_LENGTH) {
    return undefined;
  }

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return undefined;
    }
    if (!url.hostname.includes(".")) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

async function resolveAdminStore() {
  const user = await getCurrentUser();
  if (user?.role !== "STORE_ADMIN") {
    return null;
  }
  const store = await getCurrentStore();
  if (!store || user.storeId !== store.id) {
    return null;
  }
  return store;
}

async function validate(
  storeId: string,
  input: SupplierInput,
  excludeId?: string
): Promise<SupplierActionResult | null> {
  const name = input.name.trim();
  if (!name) {
    return {
      ok: false,
      error: "nameRequired",
      fieldErrors: { name: "nameRequired" },
    };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { name: "nameTooLong" },
    };
  }

  const contactName = input.contactName.trim();
  if (contactName.length > MAX_CONTACT_LENGTH) {
    return {
      ok: false,
      error: "textTooLong",
      fieldErrors: { contactName: "textTooLong" },
    };
  }

  const email = input.email.trim();
  if (
    email &&
    (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email))
  ) {
    return {
      ok: false,
      error: "invalidEmail",
      fieldErrors: { email: "invalidEmail" },
    };
  }

  const phone = input.phone.trim();
  if (phone.length > MAX_PHONE_LENGTH) {
    return {
      ok: false,
      error: "textTooLong",
      fieldErrors: { phone: "textTooLong" },
    };
  }

  const textFields: [keyof SupplierInput, number][] = [
    ["taxId", MAX_TAX_ID_LENGTH],
    ["address", MAX_ADDRESS_LENGTH],
    ["country", MAX_COUNTRY_LENGTH],
    ["paymentTerms", MAX_PAYMENT_TERMS_LENGTH],
    ["notes", MAX_NOTES_LENGTH],
  ];
  for (const [field, max] of textFields) {
    if (String(input[field] ?? "").trim().length > max) {
      return {
        ok: false,
        error: "textTooLong",
        fieldErrors: { [field]: "textTooLong" },
      };
    }
  }

  const urlFields: (keyof SupplierInput)[] = ["whatsappUrl", "website"];
  for (const field of urlFields) {
    if (normalizeUrl(String(input[field] ?? "")) === undefined) {
      return {
        ok: false,
        error: "invalidUrl",
        fieldErrors: { [field]: "invalidUrl" },
      };
    }
  }

  const duplicate = await prisma.supplier.findFirst({
    where: {
      storeId,
      name: { equals: name, mode: "insensitive" },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    return {
      ok: false,
      error: "supplierNameTaken",
      fieldErrors: { name: "supplierNameTaken" },
    };
  }

  return null;
}

function buildData(input: SupplierInput) {
  return {
    name: input.name.trim(),
    contactName: nullable(input.contactName),
    email: nullable(input.email),
    phone: nullable(input.phone),
    whatsappUrl: normalizeUrl(input.whatsappUrl) ?? null,
    isActive: input.isActive,
    taxId: nullable(input.taxId),
    address: nullable(input.address),
    country: nullable(input.country),
    website: normalizeUrl(input.website) ?? null,
    paymentTerms: nullable(input.paymentTerms),
    notes: nullable(input.notes),
  };
}

export async function createSupplier(
  input: SupplierInput
): Promise<SupplierActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const invalid = await validate(store.id, input);
  if (invalid) {
    return invalid;
  }

  await prisma.supplier.create({
    data: { ...buildData(input), storeId: store.id },
  });

  revalidatePath("/admin/suppliers");

  return { ok: true };
}

export async function updateSupplier(
  id: string,
  input: SupplierInput
): Promise<SupplierActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const existing = await prisma.supplier.findFirst({
    where: { id, storeId: store.id },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "supplierNotFound" };
  }

  const invalid = await validate(store.id, input, id);
  if (invalid) {
    return invalid;
  }

  await prisma.supplier.update({
    where: { id },
    data: buildData(input),
  });

  revalidatePath("/admin/suppliers");
  revalidatePath(`/admin/suppliers/${id}`);

  return { ok: true };
}

export async function deleteSupplier(id: string): Promise<SupplierActionResult> {
  const store = await resolveAdminStore();
  if (!store) {
    return { ok: false, error: "unauthorized" };
  }
  if (!isStoreActive(store)) {
    return { ok: false, error: "storeInactive" };
  }

  const existing = await prisma.supplier.findFirst({
    where: { id, storeId: store.id },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "supplierNotFound" };
  }

  const orderCount = await prisma.supplierOrder.count({
    where: { supplierId: id, storeId: store.id },
  });
  if (orderCount > 0) {
    return { ok: false, error: "supplierHasOrders" };
  }

  try {
    await prisma.supplier.delete({ where: { id } });
  } catch {
    return { ok: false, error: "supplierDeleteFailed" };
  }

  revalidatePath("/admin/suppliers");

  return { ok: true };
}

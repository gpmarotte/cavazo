"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import {
  SYSTEM_FONT,
  isStoreFontKey,
  normalizeStoreFont,
} from "@/theme/store-fonts";

import { getCurrentUser } from "./auth";
import { prisma } from "./prisma";
import { getCurrentStore } from "./store";

/**
 * Store branding mutations. Guarded like other store-admin actions: the caller
 * must be a STORE_ADMIN of the store resolved for the request.
 */

export type BrandingLocaleOverrides = Record<
  string,
  Record<string, string>
>;

export type BrandingInput = {
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoUrl: string;
  faviconUrl: string;
  heroImageUrl: string;
  textOverrides: {
    en?: BrandingLocaleOverrides;
    es?: BrandingLocaleOverrides;
  };
};

export type BrandingActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const HEX_PATTERN = /^#?[0-9a-fA-F]{6}$/;
const MAX_NAME_LENGTH = 100;
const LOCALES = ["en", "es"] as const;

function cleanOverrides(
  input: BrandingInput["textOverrides"]
): Prisma.InputJsonValue | null {
  const result: Record<string, unknown> = {};

  for (const locale of LOCALES) {
    const namespaces = input?.[locale];
    if (!namespaces) {
      continue;
    }

    const cleanedNamespaces: Record<string, Record<string, string>> = {};
    for (const [namespace, values] of Object.entries(namespaces)) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(values ?? {})) {
        if (typeof value === "string" && value.trim().length > 0) {
          fields[key] = value.trim();
        }
      }
      if (Object.keys(fields).length > 0) {
        cleanedNamespaces[namespace] = fields;
      }
    }

    if (Object.keys(cleanedNamespaces).length > 0) {
      result[locale] = cleanedNamespaces;
    }
  }

  return Object.keys(result).length > 0
    ? (result as Prisma.InputJsonValue)
    : null;
}

export async function updateStoreSettings(
  input: BrandingInput
): Promise<BrandingActionResult> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  const brandName = input.brandName?.trim() ?? "";
  if (brandName.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: "nameTooLong",
      fieldErrors: { brandName: "nameTooLong" },
    };
  }

  const primaryColor = input.primaryColor?.trim() ?? "";
  if (primaryColor && !HEX_PATTERN.test(primaryColor)) {
    return {
      ok: false,
      error: "invalidColor",
      fieldErrors: { primaryColor: "invalidColor" },
    };
  }

  const secondaryColor = input.secondaryColor?.trim() ?? "";
  if (secondaryColor && !HEX_PATTERN.test(secondaryColor)) {
    return {
      ok: false,
      error: "invalidColor",
      fieldErrors: { secondaryColor: "invalidColor" },
    };
  }

  const fontFamily = input.fontFamily?.trim() ?? "";
  if (fontFamily && fontFamily !== SYSTEM_FONT && !isStoreFontKey(fontFamily)) {
    return {
      ok: false,
      error: "invalidFont",
      fieldErrors: { fontFamily: "invalidFont" },
    };
  }

  const data = {
    brandName: brandName || null,
    primaryColor: primaryColor || null,
    secondaryColor: secondaryColor || null,
    fontFamily: normalizeStoreFont(fontFamily),
    logoUrl: input.logoUrl?.trim() || null,
    faviconUrl: input.faviconUrl?.trim() || null,
    heroImageUrl: input.heroImageUrl?.trim() || null,
    textOverrides: cleanOverrides(input.textOverrides) ?? Prisma.JsonNull,
  };

  await prisma.storeSettings.upsert({
    where: { storeId: store.id },
    update: data,
    create: { storeId: store.id, ...data },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  revalidatePath("/catalog");

  return { ok: true };
}

import type { PlanTier } from "@/generated/prisma/enums";

/**
 * Plan definitions. Limits are enforced server-side; pricing/price IDs live in
 * the billing provider (Stripe env vars) so this file stays provider-neutral.
 */
export type PlanLimits = {
  maxProducts: number;
  /** Maximum store-staff accounts (STORE_ADMIN), not customers. */
  maxSeats: number;
  customDomain: boolean;
  removeBranding: boolean;
  prioritySupport: boolean;
};

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  FREE: {
    maxProducts: 25,
    maxSeats: 2,
    customDomain: false,
    removeBranding: false,
    prioritySupport: false,
  },
  PRO: {
    maxProducts: 1000,
    maxSeats: 10,
    customDomain: true,
    removeBranding: true,
    prioritySupport: true,
  },
};

export function getPlanLimits(plan: PlanTier): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.FREE;
}

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Days a new store keeps full access before its trial is considered expired. */
export const TRIAL_DAYS = positiveInt(process.env.TRIAL_DAYS, 14);

/** Days a PAST_DUE store keeps serving while payment is retried. */
export const GRACE_DAYS = positiveInt(process.env.GRACE_DAYS, 7);

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Whole days from now until `date` (0 when past), or `null` when unset. */
export function daysUntil(date: Date | null | undefined): number | null {
  if (!date) {
    return null;
  }
  return Math.max(
    0,
    Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
  );
}

/** True while a PAST_DUE store is still inside its grace window. */
export function isInGracePeriod(
  status: string,
  graceEndsAt: Date | null | undefined
): boolean {
  return (
    status === "PAST_DUE" &&
    Boolean(graceEndsAt) &&
    (graceEndsAt as Date).getTime() > Date.now()
  );
}

import type { StoreStatus } from "@/generated/prisma/enums";

/**
 * Pure store-availability rules shared by the proxy and server guards.
 *
 * - ACTIVE: always available.
 * - TRIAL: available until `trialEndsAt` (null = open-ended).
 * - PAST_DUE: available during `graceEndsAt` (the billing grace window).
 * - SUSPENDED: never available.
 */
export type StoreStatusSnapshot = {
  status: StoreStatus;
  trialEndsAt?: Date | null;
  graceEndsAt?: Date | null;
};

export function isStoreActive(
  store: StoreStatusSnapshot,
  now: number = Date.now()
): boolean {
  switch (store.status) {
    case "ACTIVE":
      return true;
    case "TRIAL":
      return !store.trialEndsAt || store.trialEndsAt.getTime() > now;
    case "PAST_DUE":
      return Boolean(store.graceEndsAt && store.graceEndsAt.getTime() > now);
    default:
      return false;
  }
}

/** True when the store should be parked on the subscription page. */
export function isStoreBlocked(
  store: StoreStatusSnapshot,
  now: number = Date.now()
): boolean {
  return !isStoreActive(store, now);
}

import "server-only";

import type {
  DomainStatus,
  PlanTier,
  Role,
  StoreStatus,
  SubscriptionStatus,
} from "@/generated/prisma/enums";

import { prisma } from "./prisma";

/**
 * Platform-operator reads. Unlike every other data-access module these queries
 * intentionally span all tenants — they power the SaaS owner's console.
 */

export type PlatformStoreOwner = {
  id: string;
  email: string;
  name: string | null;
};

export type PlatformStoreListItem = {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  status: StoreStatus;
  plan: PlanTier;
  createdAt: Date;
  owner: PlatformStoreOwner | null;
  userCount: number;
  productCount: number;
  orderCount: number;
};

export type PlatformStats = {
  totalStores: number;
  active: number;
  trial: number;
  pastDue: number;
  suspended: number;
  totalProducts: number;
  totalOrders: number;
};

export type PlatformStoreDetail = PlatformStoreListItem & {
  categoryCount: number;
  domainStatus: DomainStatus;
  trialEndsAt: Date | null;
  graceEndsAt: Date | null;
  updatedAt: Date;
  subscriptionStatus: SubscriptionStatus | null;
  currentPeriodEnd: Date | null;
  statusReason: string | null;
  statusChangedAt: Date | null;
  statusChangedBy: string | null;
};

export type PlatformStoreUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  createdAt: Date;
};

export type PlatformStoreUsers = {
  store: { id: string; name: string; slug: string };
  users: PlatformStoreUser[];
};

const ownerSelect = {
  id: true,
  email: true,
  name: true,
} as const;

/**
 * Aggregate counts for the platform dashboard.
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  const [statusGroups, totalProducts, totalOrders] = await Promise.all([
    prisma.store.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.product.count(),
    prisma.purchaseOrder.count(),
  ]);

  const byStatus = new Map(
    statusGroups.map((group) => [group.status, group._count._all])
  );

  return {
    totalStores: statusGroups.reduce((acc, group) => acc + group._count._all, 0),
    active: byStatus.get("ACTIVE") ?? 0,
    trial: byStatus.get("TRIAL") ?? 0,
    pastDue: byStatus.get("PAST_DUE") ?? 0,
    suspended: byStatus.get("SUSPENDED") ?? 0,
    totalProducts,
    totalOrders,
  };
}

export type StoreListQuery = {
  search?: string;
  status?: StoreStatus;
};

/**
 * Lists every store with its owner and headline counts. Search matches name,
 * slug, or custom domain.
 */
export async function getStoresList(
  query: StoreListQuery = {}
): Promise<PlatformStoreListItem[]> {
  const search = query.search?.trim();

  const stores = await prisma.store.findMany({
    where: {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
              { domain: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      _count: { select: { users: true, products: true, orders: true } },
      users: {
        where: { role: "STORE_ADMIN" },
        select: ownerSelect,
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return stores.map((store) => ({
    id: store.id,
    name: store.name,
    slug: store.slug,
    domain: store.domain,
    status: store.status,
    plan: store.plan,
    createdAt: store.createdAt,
    owner: store.users[0] ?? null,
    userCount: store._count.users,
    productCount: store._count.products,
    orderCount: store._count.orders,
  }));
}

/**
 * Returns a single store with counts and its owner, or `null`.
 */
export async function getStoreDetail(
  id: string
): Promise<PlatformStoreDetail | null> {
  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      _count: {
        select: { users: true, products: true, orders: true, categories: true },
      },
      subscription: {
        select: { status: true, currentPeriodEnd: true },
      },
      users: {
        where: { role: "STORE_ADMIN" },
        select: ownerSelect,
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
  });

  if (!store) {
    return null;
  }

  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    domain: store.domain,
    domainStatus: store.domainStatus,
    trialEndsAt: store.trialEndsAt,
    graceEndsAt: store.graceEndsAt,
    updatedAt: store.updatedAt,
    subscriptionStatus: store.subscription?.status ?? null,
    currentPeriodEnd: store.subscription?.currentPeriodEnd ?? null,
    statusReason: store.statusReason,
    statusChangedAt: store.statusChangedAt,
    statusChangedBy: store.statusChangedBy,
    status: store.status,
    plan: store.plan,
    createdAt: store.createdAt,
    owner: store.users[0] ?? null,
    userCount: store._count.users,
    productCount: store._count.products,
    orderCount: store._count.orders,
    categoryCount: store._count.categories,
  };
}

/**
 * Every account that belongs to a tenant, for the operator roster.
 */
export async function getStoreUsers(
  id: string
): Promise<PlatformStoreUsers | null> {
  const store = await prisma.store.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      users: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!store) {
    return null;
  }

  return {
    store: { id: store.id, name: store.name, slug: store.slug },
    users: store.users,
  };
}

export type BillingOverviewRow = {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  storeStatus: StoreStatus;
  subscriptionStatus: SubscriptionStatus | null;
  provider: string | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export type BillingOverview = {
  rows: BillingOverviewRow[];
  active: number;
  pastDue: number;
  canceled: number;
  none: number;
  proStores: number;
};

/**
 * Subscription state across every store, for the platform billing overview.
 */
export async function getBillingOverview(): Promise<BillingOverview> {
  const stores = await prisma.store.findMany({
    include: {
      subscription: {
        select: {
          status: true,
          provider: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const rows: BillingOverviewRow[] = stores.map((store) => ({
    id: store.id,
    name: store.name,
    slug: store.slug,
    plan: store.plan,
    storeStatus: store.status,
    subscriptionStatus: store.subscription?.status ?? null,
    provider: store.subscription?.provider ?? null,
    currentPeriodEnd: store.subscription?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: store.subscription?.cancelAtPeriodEnd ?? false,
  }));

  return {
    rows,
    active: rows.filter((row) => row.subscriptionStatus === "ACTIVE").length,
    pastDue: rows.filter((row) => row.subscriptionStatus === "PAST_DUE").length,
    canceled: rows.filter((row) => row.subscriptionStatus === "CANCELED").length,
    none: rows.filter((row) => row.subscriptionStatus === null).length,
    proStores: rows.filter((row) => row.plan === "PRO").length,
  };
}

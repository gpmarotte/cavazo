-- M10 — Tenancy spine.
--
-- Introduces the `Store` tenant, scopes every tenant-owned row with a
-- `storeId`, and backfills all existing data to a single default store so the
-- current single-tenant behavior is preserved. `User.storeId` is nullable so a
-- future platform super-admin can exist outside any tenant; every store account
-- gets the default store here.

-- CreateEnum
CREATE TYPE "StoreStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('FREE', 'PRO');

-- CreateTable
CREATE TABLE "Store" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "domain" TEXT,
    "status" "StoreStatus" NOT NULL DEFAULT 'TRIAL',
    "plan" "PlanTier" NOT NULL DEFAULT 'FREE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Store_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Store_slug_key" ON "Store"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Store_domain_key" ON "Store"("domain");

-- Seed the single default store that all pre-existing data belongs to. The
-- fixed id is only a backfill anchor; normal rows get cuid() ids from Prisma.
INSERT INTO "Store" ("id", "name", "slug", "domain", "status", "plan", "createdAt", "updatedAt")
VALUES ('store_default', 'Cavazo', 'cavazo', NULL, 'ACTIVE', 'FREE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Add nullable columns first so the migration works against a populated
-- database.
ALTER TABLE "Category" ADD COLUMN "storeId" TEXT;
ALTER TABLE "CategoryAttribute" ADD COLUMN "storeId" TEXT;
ALTER TABLE "EmailVerificationToken" ADD COLUMN "storeId" TEXT;
ALTER TABLE "Product" ADD COLUMN "storeId" TEXT;
ALTER TABLE "PurchaseOrder" ADD COLUMN "storeId" TEXT;
ALTER TABLE "User" ADD COLUMN "storeId" TEXT;

-- Backfill every existing row into the default store.
UPDATE "Category" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;
UPDATE "CategoryAttribute" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;
UPDATE "EmailVerificationToken" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;
UPDATE "Product" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;
UPDATE "PurchaseOrder" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;
UPDATE "User" SET "storeId" = 'store_default' WHERE "storeId" IS NULL;

-- Tenant-owned rows must always have a store. `User.storeId` stays nullable.
ALTER TABLE "Category" ALTER COLUMN "storeId" SET NOT NULL;
ALTER TABLE "CategoryAttribute" ALTER COLUMN "storeId" SET NOT NULL;
ALTER TABLE "EmailVerificationToken" ALTER COLUMN "storeId" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "storeId" SET NOT NULL;
ALTER TABLE "PurchaseOrder" ALTER COLUMN "storeId" SET NOT NULL;

-- Uniqueness moves from global to per-store.
DROP INDEX "Category_slug_key";
DROP INDEX "User_email_key";

-- Replace single-column indexes with store-scoped ones.
DROP INDEX "EmailVerificationToken_email_idx";
DROP INDEX "Product_categoryId_idx";
DROP INDEX "PurchaseOrder_userId_idx";

-- CreateIndex
CREATE INDEX "Category_storeId_idx" ON "Category"("storeId");
CREATE UNIQUE INDEX "Category_storeId_slug_key" ON "Category"("storeId", "slug");
CREATE INDEX "CategoryAttribute_storeId_idx" ON "CategoryAttribute"("storeId");
CREATE INDEX "EmailVerificationToken_storeId_email_idx" ON "EmailVerificationToken"("storeId", "email");
CREATE INDEX "Product_storeId_categoryId_idx" ON "Product"("storeId", "categoryId");
CREATE INDEX "PurchaseOrder_storeId_userId_idx" ON "PurchaseOrder"("storeId", "userId");
CREATE INDEX "User_storeId_idx" ON "User"("storeId");
CREATE UNIQUE INDEX "User_storeId_email_key" ON "User"("storeId", "email");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Category" ADD CONSTRAINT "Category_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CategoryAttribute" ADD CONSTRAINT "CategoryAttribute_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Product" ADD CONSTRAINT "Product_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

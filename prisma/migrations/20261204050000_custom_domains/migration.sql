-- M15 — custom domains (PRO) + trial/grace timestamps.

CREATE TYPE "DomainStatus" AS ENUM ('NONE', 'PENDING', 'VERIFIED', 'ERROR');

ALTER TABLE "Store"
    ADD COLUMN "domainStatus" "DomainStatus" NOT NULL DEFAULT 'NONE',
    ADD COLUMN "domainVerification" JSONB,
    ADD COLUMN "domainAddedAt" TIMESTAMP(3),
    ADD COLUMN "trialEndsAt" TIMESTAMP(3),
    ADD COLUMN "graceEndsAt" TIMESTAMP(3);

-- A legacy custom domain (set before this milestone) is trusted as verified so
-- existing tenants keep resolving.
UPDATE "Store"
SET "domainStatus" = 'VERIFIED', "domainAddedAt" = COALESCE("domainAddedAt", now())
WHERE "domain" IS NOT NULL;

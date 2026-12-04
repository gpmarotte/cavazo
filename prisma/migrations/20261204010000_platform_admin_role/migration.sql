-- M12 — Platform admin + store admin roles.
--
-- Renames the store-level ADMIN role to STORE_ADMIN and adds PLATFORM_ADMIN for
-- the SaaS operator (a user with no `storeId`). A new enum type is created and
-- the column is rewritten so the change is transactional and lets later
-- migrations reference the new value immediately.

CREATE TYPE "Role_new" AS ENUM ('PLATFORM_ADMIN', 'STORE_ADMIN', 'CUSTOMER');

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE "role"::text
    WHEN 'ADMIN' THEN 'STORE_ADMIN'
    WHEN 'CUSTOMER' THEN 'CUSTOMER'
    ELSE "role"::text
  END
)::"Role_new";

ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER'::"Role_new";

DROP TYPE "Role";

ALTER TYPE "Role_new" RENAME TO "Role";

-- Status-change audit fields for the platform store detail page.

ALTER TABLE "Store"
    ADD COLUMN "statusReason" TEXT,
    ADD COLUMN "statusChangedAt" TIMESTAMP(3),
    ADD COLUMN "statusChangedBy" TEXT;

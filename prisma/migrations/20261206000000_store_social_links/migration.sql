-- Social media links shown in the storefront footer.

ALTER TABLE "StoreSettings"
    ADD COLUMN "whatsappUrl" TEXT,
    ADD COLUMN "instagramUrl" TEXT,
    ADD COLUMN "facebookUrl" TEXT;

-- Contact email shown in the storefront footer.

ALTER TABLE "StoreSettings"
    ADD COLUMN "contactEmail" TEXT;

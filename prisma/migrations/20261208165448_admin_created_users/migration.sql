-- AlterTable: admin-created accounts stay passwordless until the invitee opens
-- the verification link and chooses a password.
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- AlterTable: link an invite token to the existing account it activates.
ALTER TABLE "EmailVerificationToken" ADD COLUMN "userId" TEXT;

-- AddForeignKey
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

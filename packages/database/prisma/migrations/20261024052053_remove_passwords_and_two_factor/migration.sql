/*
  Warnings:

  - You are about to drop the column `twoFactorEnabled` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `TwoFactor` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "TwoFactor" DROP CONSTRAINT "TwoFactor_userId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "twoFactorEnabled";

-- DropTable
DROP TABLE "TwoFactor";

-- Password sign-in is gone, so nothing can use the stored password hashes.
DELETE FROM "AuthAccount" WHERE "providerId" = 'credential';

/*
  Warnings:

  - You are about to drop the column `provisionedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Account` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Operator` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Operator" DROP CONSTRAINT "Operator_accountId_fkey";

-- DropForeignKey
ALTER TABLE "Operator" DROP CONSTRAINT "Operator_userId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "provisionedAt";

-- DropTable
DROP TABLE "Account";

-- DropTable
DROP TABLE "Operator";

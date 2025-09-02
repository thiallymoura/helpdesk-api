/*
  Warnings:

  - Added the required column `category` to the `tickets` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ServiceCategory" AS ENUM ('Hardware', 'Software', 'suport', 'backup', 'Others');

-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "category" "ServiceCategory" NOT NULL;

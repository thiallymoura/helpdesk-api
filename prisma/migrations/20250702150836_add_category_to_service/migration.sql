/*
  Warnings:

  - The values [suport] on the enum `ServiceCategory` will be removed. If these variants are still used in the database, this will fail.
  - Added the required column `category` to the `services` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ServiceCategory_new" AS ENUM ('hardware', 'software', 'support', 'backup', 'others');
ALTER TABLE "services" ALTER COLUMN "category" TYPE "ServiceCategory_new" USING ("category"::text::"ServiceCategory_new");
ALTER TABLE "tickets" ALTER COLUMN "category" TYPE "ServiceCategory_new" USING ("category"::text::"ServiceCategory_new");
ALTER TYPE "ServiceCategory" RENAME TO "ServiceCategory_old";
ALTER TYPE "ServiceCategory_new" RENAME TO "ServiceCategory";
DROP TYPE "ServiceCategory_old";
COMMIT;

-- AlterTable
ALTER TABLE "services" ADD COLUMN "category" "ServiceCategory" NOT NULL DEFAULT 'others';

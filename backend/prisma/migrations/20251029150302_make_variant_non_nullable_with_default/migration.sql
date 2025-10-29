/*
  Warnings:

  - Made the column `variant` on table `Card` required. This step will fail if there are existing NULL values in that column.

*/
-- First, delete duplicate cards (keep only the most recent one)
DELETE FROM "Card" a USING "Card" b
WHERE a."id" < b."id"
  AND a."setCode" = b."setCode"
  AND a."number" = b."number"
  AND (a."variant" IS NULL AND b."variant" IS NULL);

-- Update all NULL variants to empty string
UPDATE "Card" SET "variant" = '' WHERE "variant" IS NULL;

-- AlterTable
ALTER TABLE "Card" ALTER COLUMN "variant" SET NOT NULL,
ALTER COLUMN "variant" SET DEFAULT '';

-- AlterTable
ALTER TABLE "CardTranslation" ADD COLUMN "subtypes" TEXT[] DEFAULT ARRAY[]::TEXT[];

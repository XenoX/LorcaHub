-- AlterTable
ALTER TABLE "CardTranslation" ADD COLUMN     "abilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "keywordAbilities" TEXT[] DEFAULT ARRAY[]::TEXT[];

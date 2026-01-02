-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN "allowedProxySets" TEXT[] DEFAULT ARRAY[]::TEXT[];

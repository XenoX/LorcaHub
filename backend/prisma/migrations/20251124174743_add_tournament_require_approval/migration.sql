-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN IF NOT EXISTS "requireApproval" BOOLEAN NOT NULL DEFAULT false;
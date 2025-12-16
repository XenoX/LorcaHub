-- AlterTable
ALTER TABLE "DuelRoom" ADD COLUMN "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Update existing rooms to set lastActivityAt to createdAt
UPDATE "DuelRoom" SET "lastActivityAt" = "createdAt";

-- CreateIndex
CREATE INDEX "DuelRoom_status_lastActivityAt_idx" ON "DuelRoom"("status", "lastActivityAt");

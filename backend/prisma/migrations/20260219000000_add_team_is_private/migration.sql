-- AlterTable
ALTER TABLE "Team" ADD COLUMN "isPrivate" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Team_isPrivate_idx" ON "Team"("isPrivate");

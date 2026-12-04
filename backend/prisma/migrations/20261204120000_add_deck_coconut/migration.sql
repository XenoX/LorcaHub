-- AlterTable
ALTER TABLE "Deck" ADD COLUMN "coconutKey" TEXT;

-- CreateIndex
CREATE INDEX "Deck_coconutKey_idx" ON "Deck"("coconutKey");

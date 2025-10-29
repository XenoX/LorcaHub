-- DropIndex
DROP INDEX "Card_globalId_key";

-- CreateIndex
CREATE INDEX "Card_globalId_idx" ON "Card"("globalId");

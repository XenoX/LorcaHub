-- AlterTable
ALTER TABLE "DeckCard" ADD COLUMN "isSideboard" BOOLEAN NOT NULL DEFAULT false;

-- DropIndex
DROP INDEX "DeckCard_deckId_cardId_key";

-- CreateIndex
CREATE UNIQUE INDEX "DeckCard_deckId_cardId_isSideboard_key" ON "DeckCard"("deckId", "cardId", "isSideboard");

-- CreateIndex
CREATE INDEX "DeckCard_deckId_isSideboard_idx" ON "DeckCard"("deckId", "isSideboard");

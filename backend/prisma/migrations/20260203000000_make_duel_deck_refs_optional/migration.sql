-- DropForeignKey
ALTER TABLE "DuelGameState" DROP CONSTRAINT IF EXISTS "DuelGameState_player1DeckId_fkey";
ALTER TABLE "DuelGameState" DROP CONSTRAINT IF EXISTS "DuelGameState_player2DeckId_fkey";

-- AlterTable
ALTER TABLE "DuelGameState" ALTER COLUMN "player1DeckId" DROP NOT NULL;
ALTER TABLE "DuelGameState" ALTER COLUMN "player2DeckId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player1DeckId_fkey" FOREIGN KEY ("player1DeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player2DeckId_fkey" FOREIGN KEY ("player2DeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

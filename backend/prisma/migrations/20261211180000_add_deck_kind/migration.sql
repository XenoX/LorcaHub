-- CreateEnum
CREATE TYPE "DeckKind" AS ENUM ('DECK', 'LIST');

-- AlterTable
ALTER TABLE "Deck" ADD COLUMN     "kind" "DeckKind" NOT NULL DEFAULT 'DECK';

-- CreateIndex
CREATE INDEX "Deck_kind_idx" ON "Deck"("kind");

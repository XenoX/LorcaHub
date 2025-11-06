-- CreateTable
CREATE TABLE "TournamentDeck" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "format" "DeckFormat" NOT NULL,
    "colors" TEXT[],
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "originalDeckId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentDeckCard" (
    "id" TEXT NOT NULL,
    "tournamentDeckId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "isSideboard" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TournamentDeckCard_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "TournamentParticipant" ADD COLUMN "tournamentDeckId" TEXT;

-- CreateIndex
CREATE INDEX "TournamentDeck_originalDeckId_idx" ON "TournamentDeck"("originalDeckId");

-- CreateIndex
CREATE INDEX "TournamentDeckCard_tournamentDeckId_idx" ON "TournamentDeckCard"("tournamentDeckId");

-- CreateIndex
CREATE INDEX "TournamentDeckCard_cardId_idx" ON "TournamentDeckCard"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentDeckCard_tournamentDeckId_cardId_isSideboard_key" ON "TournamentDeckCard"("tournamentDeckId", "cardId", "isSideboard");

-- CreateIndex
CREATE INDEX "TournamentParticipant_tournamentDeckId_idx" ON "TournamentParticipant"("tournamentDeckId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentParticipant_tournamentDeckId_key" ON "TournamentParticipant"("tournamentDeckId");

-- AddForeignKey
ALTER TABLE "TournamentDeck" ADD CONSTRAINT "TournamentDeck_originalDeckId_fkey" FOREIGN KEY ("originalDeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentDeckCard" ADD CONSTRAINT "TournamentDeckCard_tournamentDeckId_fkey" FOREIGN KEY ("tournamentDeckId") REFERENCES "TournamentDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentDeckCard" ADD CONSTRAINT "TournamentDeckCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_tournamentDeckId_fkey" FOREIGN KEY ("tournamentDeckId") REFERENCES "TournamentDeck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

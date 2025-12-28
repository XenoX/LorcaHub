-- AlterTable
ALTER TABLE "DeckPlaySession" ADD COLUMN "tournamentId" TEXT,
ADD COLUMN "tournamentParticipantId" TEXT;

-- AlterTable
ALTER TABLE "DeckPlayMatch" ADD COLUMN "tournamentMatchId" TEXT;

-- CreateIndex
CREATE INDEX "DeckPlaySession_tournamentId_idx" ON "DeckPlaySession"("tournamentId");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_tournamentMatchId_idx" ON "DeckPlayMatch"("tournamentMatchId");

-- AddForeignKey
ALTER TABLE "DeckPlaySession" ADD CONSTRAINT "DeckPlaySession_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_tournamentMatchId_fkey" FOREIGN KEY ("tournamentMatchId") REFERENCES "TournamentMatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

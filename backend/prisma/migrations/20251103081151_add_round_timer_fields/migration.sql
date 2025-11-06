-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "roundDurationMinutes" INTEGER;

-- AlterTable
ALTER TABLE "TournamentRound" ADD COLUMN     "startedAt" TIMESTAMP(3);

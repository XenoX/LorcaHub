-- AlterTable
ALTER TABLE "TournamentStanding" ADD COLUMN     "eliminationLosses" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "eliminationWins" INTEGER NOT NULL DEFAULT 0;

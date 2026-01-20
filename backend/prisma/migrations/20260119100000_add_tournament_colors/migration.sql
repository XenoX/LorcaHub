-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN "requireColors" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Tournament" ADD COLUMN "publicColors" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TournamentParticipant" ADD COLUMN "colors" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "liveStandings" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "publicStandings" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "DuelRoom" ADD COLUMN     "revealedHands" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "trainingMode" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TournamentParticipant" ALTER COLUMN "colors" DROP DEFAULT;

-- CreateEnum
CREATE TYPE "RoundType" AS ENUM ('SWISS', 'ELIMINATION');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TournamentStructure" ADD VALUE 'SINGLE_ELIMINATION';
ALTER TYPE "TournamentStructure" ADD VALUE 'HYBRID';

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "eliminationStartRound" INTEGER,
ADD COLUMN     "thirdPlaceMatch" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "topCutMatchFormat" "MatchFormat",
ADD COLUMN     "topCutSize" INTEGER;

-- AlterTable
ALTER TABLE "TournamentMatch" ADD COLUMN     "bracketPosition" INTEGER,
ADD COLUMN     "isThirdPlaceMatch" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "nextMatchId" TEXT;

-- AlterTable
ALTER TABLE "TournamentRound" ADD COLUMN     "eliminationRound" TEXT,
ADD COLUMN     "roundType" "RoundType" NOT NULL DEFAULT 'SWISS';

-- CreateIndex
CREATE INDEX "TournamentMatch_nextMatchId_idx" ON "TournamentMatch"("nextMatchId");

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.

ALTER TYPE "DuelActionType" ADD VALUE 'DECLARE_DRAW';
ALTER TYPE "DuelActionType" ADD VALUE 'CONFIRM_DRAW';
ALTER TYPE "DuelActionType" ADD VALUE 'REJECT_DRAW';

-- AlterEnum
ALTER TYPE "DuelRoomStatus" ADD VALUE 'BETWEEN_GAMES';

-- AlterTable
ALTER TABLE "DuelGameState" ADD COLUMN     "drawClaimBy" INTEGER;

-- AlterTable
ALTER TABLE "DuelRoom" ADD COLUMN     "currentGameNumber" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "draws" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "matchFormat" "MatchFormat" NOT NULL DEFAULT 'BO1',
ADD COLUMN     "matchId" TEXT,
ADD COLUMN     "player1Wins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "player2Wins" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "DuelRoom_matchId_idx" ON "DuelRoom"("matchId");

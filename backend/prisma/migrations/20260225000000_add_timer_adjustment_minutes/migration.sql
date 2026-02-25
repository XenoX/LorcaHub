-- AlterTable
ALTER TABLE "TournamentRound" ADD COLUMN "timerAdjustmentMinutes" INTEGER NOT NULL DEFAULT 0;

-- AlterEnum
ALTER TYPE "TournamentActionType" ADD VALUE 'TIMER_ADJUSTED';

-- Add new TournamentActionType enum values
ALTER TYPE "TournamentActionType" ADD VALUE IF NOT EXISTS 'TIME_EXTENSION_ADDED';
ALTER TYPE "TournamentActionType" ADD VALUE IF NOT EXISTS 'TIMER_STARTED';

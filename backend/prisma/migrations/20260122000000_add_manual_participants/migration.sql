-- AlterTable: Add manual participant support
-- This allows tournament organizers to add participants without Discord/LorcaHub accounts

-- Make userId optional (for manual participants who don't have an account)
ALTER TABLE "TournamentParticipant" ALTER COLUMN "userId" DROP NOT NULL;

-- Add isManual flag to identify manually added participants
ALTER TABLE "TournamentParticipant" ADD COLUMN "isManual" BOOLEAN NOT NULL DEFAULT false;

-- Add pseudo field for manual participant display names
ALTER TABLE "TournamentParticipant" ADD COLUMN "pseudo" TEXT;

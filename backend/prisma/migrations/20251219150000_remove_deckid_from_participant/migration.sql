-- AlterTable: Remove deckId column from TournamentParticipant
-- This field was a vestige that referenced the original deck but was never used
-- The original deck reference is stored in TournamentDeck.originalDeckId instead

ALTER TABLE "TournamentParticipant" DROP COLUMN IF EXISTS "deckId";

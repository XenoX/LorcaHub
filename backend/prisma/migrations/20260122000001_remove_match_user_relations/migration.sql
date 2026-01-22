-- Remove foreign key constraints on player1Id, player2Id, winnerId
-- These fields now store participantId instead of userId to support manual participants

-- Drop foreign key constraints
ALTER TABLE "TournamentMatch" DROP CONSTRAINT IF EXISTS "TournamentMatch_player1Id_fkey";
ALTER TABLE "TournamentMatch" DROP CONSTRAINT IF EXISTS "TournamentMatch_player2Id_fkey";
ALTER TABLE "TournamentMatch" DROP CONSTRAINT IF EXISTS "TournamentMatch_winnerId_fkey";

-- Migrate existing data: convert userId to participantId
-- Update player1Id from userId to participantId
UPDATE "TournamentMatch" m
SET "player1Id" = p.id
FROM "TournamentParticipant" p
WHERE m."player1Id" = p."userId"
AND m."tournamentId" = p."tournamentId"
AND p."userId" IS NOT NULL;

-- Update player2Id from userId to participantId
UPDATE "TournamentMatch" m
SET "player2Id" = p.id
FROM "TournamentParticipant" p
WHERE m."player2Id" = p."userId"
AND m."tournamentId" = p."tournamentId"
AND p."userId" IS NOT NULL;

-- Update winnerId from userId to participantId
UPDATE "TournamentMatch" m
SET "winnerId" = p.id
FROM "TournamentParticipant" p
WHERE m."winnerId" = p."userId"
AND m."tournamentId" = p."tournamentId"
AND p."userId" IS NOT NULL;

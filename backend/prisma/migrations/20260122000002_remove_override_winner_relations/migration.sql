-- DropForeignKey
ALTER TABLE "TournamentMatchResultOverride" DROP CONSTRAINT IF EXISTS "TournamentMatchResultOverride_previousWinnerId_fkey";

-- DropForeignKey
ALTER TABLE "TournamentMatchResultOverride" DROP CONSTRAINT IF EXISTS "TournamentMatchResultOverride_newWinnerId_fkey";

-- Migrate existing data: convert userId to participantId
-- Update previousWinnerId from userId to participantId
UPDATE "TournamentMatchResultOverride" o
SET "previousWinnerId" = p.id
FROM "TournamentParticipant" p, "TournamentMatch" m
WHERE o."previousWinnerId" = p."userId"
AND o."matchId" = m."id"
AND m."tournamentId" = p."tournamentId"
AND p."userId" IS NOT NULL
AND o."previousWinnerId" IS NOT NULL;

-- Update newWinnerId from userId to participantId
UPDATE "TournamentMatchResultOverride" o
SET "newWinnerId" = p.id
FROM "TournamentParticipant" p, "TournamentMatch" m
WHERE o."newWinnerId" = p."userId"
AND o."matchId" = m."id"
AND m."tournamentId" = p."tournamentId"
AND p."userId" IS NOT NULL
AND o."newWinnerId" IS NOT NULL;

-- Note: previousWinnerId and newWinnerId are now participantIds, not userIds
-- No foreign key relation needed as participants can be manual or deleted

-- CreateEnum
CREATE TYPE "TournamentRole" AS ENUM ('ADMIN', 'HEAD_JUDGE', 'JUDGE');

-- CreateTable
CREATE TABLE "TournamentStaff" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "TournamentRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentStaff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TournamentStaff_tournamentId_idx" ON "TournamentStaff"("tournamentId");

-- CreateIndex
CREATE INDEX "TournamentStaff_userId_idx" ON "TournamentStaff"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStaff_tournamentId_userId_key" ON "TournamentStaff"("tournamentId", "userId");

-- AddForeignKey
ALTER TABLE "TournamentStaff" ADD CONSTRAINT "TournamentStaff_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStaff" ADD CONSTRAINT "TournamentStaff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migrate existing tournamentOrganizer to TournamentStaff as ADMIN
INSERT INTO "TournamentStaff" ("id", "tournamentId", "userId", "role", "createdAt")
SELECT gen_random_uuid(), "id", "tournamentOrganizerId", 'ADMIN', NOW()
FROM "Tournament"
WHERE "tournamentOrganizerId" IS NOT NULL;

-- Migrate existing headJudge to TournamentStaff as HEAD_JUDGE (avoid duplicates)
INSERT INTO "TournamentStaff" ("id", "tournamentId", "userId", "role", "createdAt")
SELECT gen_random_uuid(), t."id", t."headJudgeId", 'HEAD_JUDGE', NOW()
FROM "Tournament" t
WHERE t."headJudgeId" IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM "TournamentStaff" ts
    WHERE ts."tournamentId" = t."id" AND ts."userId" = t."headJudgeId"
);

-- Migrate existing JUDGE participants to TournamentStaff (avoid duplicates)
INSERT INTO "TournamentStaff" ("id", "tournamentId", "userId", "role", "createdAt")
SELECT gen_random_uuid(), tp."tournamentId", tp."userId", 'JUDGE', tp."createdAt"
FROM "TournamentParticipant" tp
WHERE tp."role" = 'JUDGE'
AND NOT EXISTS (
    SELECT 1 FROM "TournamentStaff" ts
    WHERE ts."tournamentId" = tp."tournamentId" AND ts."userId" = tp."userId"
);

-- Delete JUDGE participants (now in TournamentStaff)
DELETE FROM "TournamentParticipant" WHERE "role" = 'JUDGE';

-- Remove JUDGE from ParticipantRole enum
-- First, alter the column to use a temporary type
ALTER TABLE "TournamentParticipant" ALTER COLUMN "role" TYPE TEXT;

-- Drop the old enum
DROP TYPE "ParticipantRole";

-- Create the new enum without JUDGE
CREATE TYPE "ParticipantRole" AS ENUM ('PLAYER', 'STREAMER');

-- Convert back to enum
ALTER TABLE "TournamentParticipant" ALTER COLUMN "role" TYPE "ParticipantRole" USING "role"::"ParticipantRole";

-- DropIndex
DROP INDEX IF EXISTS "Tournament_tournamentOrganizerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "Tournament_headJudgeId_idx";

-- DropForeignKey
ALTER TABLE "Tournament" DROP CONSTRAINT IF EXISTS "Tournament_tournamentOrganizerId_fkey";

-- DropForeignKey
ALTER TABLE "Tournament" DROP CONSTRAINT IF EXISTS "Tournament_headJudgeId_fkey";

-- AlterTable - Drop old columns
ALTER TABLE "Tournament" DROP COLUMN IF EXISTS "tournamentOrganizerId";
ALTER TABLE "Tournament" DROP COLUMN IF EXISTS "headJudgeId";

-- AlterEnum
ALTER TYPE "ParticipantStatus" ADD VALUE 'WAITLISTED';

-- AlterTable
ALTER TABLE "TournamentParticipant" ADD COLUMN     "approvalOrder" INTEGER;

-- CreateEnum
CREATE TYPE "TournamentStructure" AS ENUM ('SWISS');

-- CreateEnum
CREATE TYPE "TournamentMatchStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "MatchResultType" AS ENUM ('WIN_2_0', 'WIN_2_1', 'DRAW_1_1_1', 'BYE');

-- CreateEnum
CREATE TYPE "TournamentActionType" AS ENUM ('TOURNAMENT_CREATED', 'TOURNAMENT_PUBLISHED', 'TOURNAMENT_STARTED', 'ROUND_GENERATED', 'ROUND_PUBLISHED', 'MATCH_EDITED', 'RESULT_REPORTED', 'RESULT_OVERRIDDEN', 'PLAYER_DROPPED', 'TOURNAMENT_COMPLETED', 'TOURNAMENT_CANCELLED');

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "currentRound" INTEGER,
ADD COLUMN     "numberOfRounds" INTEGER,
ADD COLUMN     "structure" "TournamentStructure" NOT NULL DEFAULT 'SWISS';

-- CreateTable
CREATE TABLE "TournamentRound" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "TournamentRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentMatch" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "tableNumber" INTEGER,
    "player1Id" TEXT,
    "player2Id" TEXT,
    "isBye" BOOLEAN NOT NULL DEFAULT false,
    "status" "TournamentMatchStatus" NOT NULL DEFAULT 'PENDING',
    "winnerId" TEXT,
    "resultType" "MatchResultType",
    "reportedById" TEXT,
    "reportedAt" TIMESTAMP(3),
    "canBeOverridden" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentMatchResultOverride" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "overriddenById" TEXT NOT NULL,
    "previousWinnerId" TEXT,
    "previousResult" "MatchResultType",
    "newWinnerId" TEXT,
    "newResult" "MatchResultType" NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentMatchResultOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentStanding" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "matchPoints" INTEGER NOT NULL DEFAULT 0,
    "matchWins" INTEGER NOT NULL DEFAULT 0,
    "matchLosses" INTEGER NOT NULL DEFAULT 0,
    "matchDraws" INTEGER NOT NULL DEFAULT 0,
    "gameWins" INTEGER NOT NULL DEFAULT 0,
    "gameLosses" INTEGER NOT NULL DEFAULT 0,
    "omwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ogwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isDropped" BOOLEAN NOT NULL DEFAULT false,
    "droppedAfterRound" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentStanding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentActionHistory" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT,
    "actionType" "TournamentActionType" NOT NULL,
    "actionData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentActionHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TournamentRound_tournamentId_roundNumber_idx" ON "TournamentRound"("tournamentId", "roundNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentRound_tournamentId_roundNumber_key" ON "TournamentRound"("tournamentId", "roundNumber");

-- CreateIndex
CREATE INDEX "TournamentMatch_roundId_idx" ON "TournamentMatch"("roundId");

-- CreateIndex
CREATE INDEX "TournamentMatch_tournamentId_idx" ON "TournamentMatch"("tournamentId");

-- CreateIndex
CREATE INDEX "TournamentMatch_player1Id_idx" ON "TournamentMatch"("player1Id");

-- CreateIndex
CREATE INDEX "TournamentMatch_player2Id_idx" ON "TournamentMatch"("player2Id");

-- CreateIndex
CREATE INDEX "TournamentMatch_status_idx" ON "TournamentMatch"("status");

-- CreateIndex
CREATE INDEX "TournamentMatchResultOverride_matchId_idx" ON "TournamentMatchResultOverride"("matchId");

-- CreateIndex
CREATE INDEX "TournamentMatchResultOverride_overriddenById_idx" ON "TournamentMatchResultOverride"("overriddenById");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStanding_participantId_key" ON "TournamentStanding"("participantId");

-- CreateIndex
CREATE INDEX "TournamentStanding_tournamentId_matchPoints_idx" ON "TournamentStanding"("tournamentId", "matchPoints");

-- CreateIndex
CREATE INDEX "TournamentStanding_participantId_idx" ON "TournamentStanding"("participantId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStanding_tournamentId_participantId_key" ON "TournamentStanding"("tournamentId", "participantId");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_tournamentId_createdAt_idx" ON "TournamentActionHistory"("tournamentId", "createdAt");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_userId_idx" ON "TournamentActionHistory"("userId");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_actionType_idx" ON "TournamentActionHistory"("actionType");

-- AddForeignKey
ALTER TABLE "TournamentRound" ADD CONSTRAINT "TournamentRound_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "TournamentRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_player1Id_fkey" FOREIGN KEY ("player1Id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_player2Id_fkey" FOREIGN KEY ("player2Id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "TournamentMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_overriddenById_fkey" FOREIGN KEY ("overriddenById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_previousWinnerId_fkey" FOREIGN KEY ("previousWinnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_newWinnerId_fkey" FOREIGN KEY ("newWinnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStanding" ADD CONSTRAINT "TournamentStanding_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStanding" ADD CONSTRAINT "TournamentStanding_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "TournamentParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentActionHistory" ADD CONSTRAINT "TournamentActionHistory_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentActionHistory" ADD CONSTRAINT "TournamentActionHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

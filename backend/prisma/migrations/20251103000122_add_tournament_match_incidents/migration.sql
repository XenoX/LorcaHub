-- CreateTable
CREATE TABLE "TournamentMatchIncident" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "reportedById" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentMatchIncident_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_matchId_idx" ON "TournamentMatchIncident"("matchId");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_reportedById_idx" ON "TournamentMatchIncident"("reportedById");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_resolvedById_idx" ON "TournamentMatchIncident"("resolvedById");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_resolved_idx" ON "TournamentMatchIncident"("resolved");

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "TournamentMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

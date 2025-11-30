-- AlterTable
ALTER TABLE "TournamentMatch" ADD COLUMN "timeExtensionGrantedAt" TIMESTAMP(3),
ADD COLUMN "timeExtensionGrantedById" TEXT,
ADD COLUMN "timeExtensionMinutes" INTEGER;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_timeExtensionGrantedById_fkey" FOREIGN KEY ("timeExtensionGrantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

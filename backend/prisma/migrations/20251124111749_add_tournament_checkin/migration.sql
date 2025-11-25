-- AlterTable: Add check-in configuration to Tournament
ALTER TABLE "Tournament" ADD COLUMN "checkInEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Tournament" ADD COLUMN "checkInStartMinutes" INTEGER NOT NULL DEFAULT 60;
ALTER TABLE "Tournament" ADD COLUMN "checkInEndMinutes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable: Add check-in status to TournamentParticipant
ALTER TABLE "TournamentParticipant" ADD COLUMN "checkedIn" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "TournamentParticipant" ADD COLUMN "checkedInAt" TIMESTAMP(3);
ALTER TABLE "TournamentParticipant" ADD COLUMN "checkedInById" TEXT;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_checkedInById_fkey" FOREIGN KEY ("checkedInById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

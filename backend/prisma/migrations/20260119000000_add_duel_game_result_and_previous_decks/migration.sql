-- CreateTable
CREATE TABLE "DuelGameResult" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "gameNumber" INTEGER NOT NULL,
    "winnerId" TEXT,
    "firstPlayer" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelGameResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DuelGameResult_roomId_idx" ON "DuelGameResult"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX "DuelGameResult_roomId_gameNumber_key" ON "DuelGameResult"("roomId", "gameNumber");

-- AddForeignKey
ALTER TABLE "DuelGameResult" ADD CONSTRAINT "DuelGameResult_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameResult" ADD CONSTRAINT "DuelGameResult_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "DuelGameState" ADD COLUMN "previousPlayer1DeckId" TEXT;
ALTER TABLE "DuelGameState" ADD COLUMN "previousPlayer2DeckId" TEXT;

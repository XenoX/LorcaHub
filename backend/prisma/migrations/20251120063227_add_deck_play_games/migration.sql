/*
  Warnings:

  - You are about to drop the column `notes` on the `DeckPlayMatch` table. All the data in the column will be lost.
  - You are about to drop the column `result` on the `DeckPlayMatch` table. All the data in the column will be lost.
  - You are about to drop the column `score` on the `DeckPlayMatch` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "DeckPlayGameResult" AS ENUM ('WIN', 'LOSS', 'DRAW');

-- AlterTable
ALTER TABLE "DeckPlayMatch" DROP COLUMN "notes",
DROP COLUMN "result",
DROP COLUMN "score";

-- DropEnum
DROP TYPE "DeckPlayMatchResult";

-- CreateTable
CREATE TABLE "DeckPlayGame" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "gameNumber" INTEGER NOT NULL,
    "result" "DeckPlayGameResult" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlayGame_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeckPlayGame_matchId_idx" ON "DeckPlayGame"("matchId");

-- CreateIndex
CREATE INDEX "DeckPlayGame_createdAt_idx" ON "DeckPlayGame"("createdAt");

-- AddForeignKey
ALTER TABLE "DeckPlayGame" ADD CONSTRAINT "DeckPlayGame_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "DeckPlayMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

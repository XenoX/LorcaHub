-- CreateEnum
CREATE TYPE "DeckPlayMatchResult" AS ENUM ('WIN', 'LOSS', 'DRAW');

-- CreateTable
CREATE TABLE "DeckPlaySession" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "deckSnapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlaySession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckPlayMatch" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "opponentName" TEXT,
    "opponentColors" TEXT[],
    "opponentArchetypes" TEXT[],
    "result" "DeckPlayMatchResult" NOT NULL,
    "format" "MatchFormat" NOT NULL,
    "score" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlayMatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeckPlaySession_deckId_idx" ON "DeckPlaySession"("deckId");

-- CreateIndex
CREATE INDEX "DeckPlaySession_createdAt_idx" ON "DeckPlaySession"("createdAt");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_sessionId_idx" ON "DeckPlayMatch"("sessionId");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_createdAt_idx" ON "DeckPlayMatch"("createdAt");

-- AddForeignKey
ALTER TABLE "DeckPlaySession" ADD CONSTRAINT "DeckPlaySession_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "DeckPlaySession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

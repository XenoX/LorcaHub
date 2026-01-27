-- AlterTable
ALTER TABLE "DeckPlayMatch" ADD COLUMN "createdById" TEXT,
ADD COLUMN "duelRoomId" TEXT;

-- AlterTable
ALTER TABLE "DuelGameState" ADD COLUMN "player1TrackingMatchId" TEXT,
ADD COLUMN "player1TrackingSessionId" TEXT,
ADD COLUMN "player2TrackingMatchId" TEXT,
ADD COLUMN "player2TrackingSessionId" TEXT;

-- Migrate existing matches: set createdById from session -> deck -> userId
UPDATE "DeckPlayMatch" m
SET "createdById" = d."userId"
FROM "DeckPlaySession" s
JOIN "Deck" d ON s."deckId" = d."id"
WHERE m."sessionId" = s."id"
AND m."createdById" IS NULL;

-- CreateIndex
CREATE INDEX "DeckPlayMatch_createdById_idx" ON "DeckPlayMatch"("createdById");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_duelRoomId_idx" ON "DeckPlayMatch"("duelRoomId");

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

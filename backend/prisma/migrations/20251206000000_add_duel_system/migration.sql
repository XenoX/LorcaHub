-- CreateEnum
CREATE TYPE "DuelRoomStatus" AS ENUM ('WAITING', 'DECK_SELECTION', 'TOSS', 'STARTING_HANDS', 'MULLIGAN', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "DuelActionType" AS ENUM (
  -- Game flow
  'JOIN_ROOM',
  'SELECT_DECK',
  'READY',
  'DRAW_STARTING_HAND',
  'MULLIGAN',
  'NEXT_TURN',
  -- Card movements
  'DRAW_CARD',
  'PLAY_CARD',
  'DISCARD_CARD',
  'MOVE_FROM_HAND_TO_DECK',
  'INK_CARD_FROM_HAND',
  'INK_CARD_FROM_DECK',
  'INK_CARD_FROM_BOARD',
  'MOVE_TO_BOARD',
  'MOVE_TO_HAND',
  'MOVE_TO_DECK',
  'MOVE_TO_DISCARD',
  -- Movements from discard
  'MOVE_FROM_DISCARD_TO_HAND',
  'MOVE_FROM_DISCARD_TO_INK',
  'MOVE_FROM_DISCARD_TO_DECK',
  'MOVE_FROM_DISCARD_TO_BOARD',
  -- Movements from ink
  'MOVE_FROM_INK_TO_HAND',
  'MOVE_FROM_INK_TO_DISCARD',
  'MOVE_FROM_INK_TO_BOARD',
  'MOVE_FROM_INK_TO_DECK',
  -- Card states
  'TAP_CARD',
  'UNTAP_CARD',
  'ADD_MARKER',
  'REMOVE_MARKER',
  -- Advanced actions
  'SCRY_START',
  'SCRY_COMPLETE',
  'REVEAL_TOP_CARD',
  'REVEAL_HAND_CARD',
  'REVEAL_FULL_HAND',
  'REVEAL_INK_CARDS',
  'CHOOSE_OPPONENT_HAND_CARDS',
  'CHOOSE_OPPONENT_BOARD_CARDS',
  'SHUFFLE_DECK',
  -- Boost (stacked cards)
  'BOOST_FROM_DECK',
  'BOOST_FROM_HAND',
  'BOOST_FROM_DISCARD',
  'REVEAL_STACKED_CARD',
  'MOVE_STACKED_TO_HAND',
  'MOVE_STACKED_TO_DISCARD',
  'MOVE_STACKED_TO_DECK',
  'MOVE_STACKED_TO_BOARD',
  'MOVE_STACKED_TO_INK',
  -- Alter
  'ALTER_FROM_HAND',
  -- Location
  'MOVE_TO_LOCATION',
  'LEAVE_LOCATION',
  -- Lore
  'UPDATE_LORE',
  -- End game
  'SURRENDER',
  'DECLARE_VICTORY',
  'CONFIRM_VICTORY',
  'REJECT_VICTORY'
);

-- CreateTable
CREATE TABLE "DuelRoom" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guestId" TEXT,
    "format" "DeckFormat" NOT NULL,
    "allowSpectators" BOOLEAN NOT NULL DEFAULT false,
    "spectatorCanSeeHands" BOOLEAN NOT NULL DEFAULT false,
    "status" "DuelRoomStatus" NOT NULL DEFAULT 'WAITING',
    "winnerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "DuelRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelGameState" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "player1State" JSONB NOT NULL,
    "player1DeckId" TEXT NOT NULL,
    "player2State" JSONB NOT NULL,
    "player2DeckId" TEXT NOT NULL,
    "player1Ready" BOOLEAN NOT NULL DEFAULT false,
    "player2Ready" BOOLEAN NOT NULL DEFAULT false,
    "currentTurn" INTEGER NOT NULL DEFAULT 1,
    "activePlayer" INTEGER NOT NULL DEFAULT 1,
    "phase" TEXT NOT NULL DEFAULT 'starting',
    "victoryClaimBy" INTEGER,
    "tossMethod" TEXT,
    "firstPlayer" INTEGER,
    "tossCompletedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DuelGameState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelHistory" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "turn" INTEGER NOT NULL,
    "actionType" "DuelActionType" NOT NULL,
    "actionData" JSONB NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelChatMessage" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelSpectator" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelSpectator_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DuelRoom_code_key" ON "DuelRoom"("code");

-- CreateIndex
CREATE INDEX "DuelRoom_code_idx" ON "DuelRoom"("code");

-- CreateIndex
CREATE INDEX "DuelRoom_hostId_idx" ON "DuelRoom"("hostId");

-- CreateIndex
CREATE INDEX "DuelRoom_guestId_idx" ON "DuelRoom"("guestId");

-- CreateIndex
CREATE INDEX "DuelRoom_status_idx" ON "DuelRoom"("status");

-- CreateIndex
CREATE UNIQUE INDEX "DuelGameState_roomId_key" ON "DuelGameState"("roomId");

-- CreateIndex
CREATE INDEX "DuelGameState_roomId_idx" ON "DuelGameState"("roomId");

-- CreateIndex
CREATE INDEX "DuelHistory_roomId_turn_idx" ON "DuelHistory"("roomId", "turn");

-- CreateIndex
CREATE INDEX "DuelHistory_roomId_timestamp_idx" ON "DuelHistory"("roomId", "timestamp");

-- CreateIndex
CREATE INDEX "DuelHistory_playerId_idx" ON "DuelHistory"("playerId");

-- CreateIndex
CREATE INDEX "DuelChatMessage_roomId_createdAt_idx" ON "DuelChatMessage"("roomId", "createdAt");

-- CreateIndex
CREATE INDEX "DuelChatMessage_senderId_idx" ON "DuelChatMessage"("senderId");

-- CreateIndex
CREATE INDEX "DuelSpectator_roomId_idx" ON "DuelSpectator"("roomId");

-- CreateIndex
CREATE INDEX "DuelSpectator_userId_idx" ON "DuelSpectator"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DuelSpectator_roomId_userId_key" ON "DuelSpectator"("roomId", "userId");

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player1DeckId_fkey" FOREIGN KEY ("player1DeckId") REFERENCES "Deck"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player2DeckId_fkey" FOREIGN KEY ("player2DeckId") REFERENCES "Deck"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelHistory" ADD CONSTRAINT "DuelHistory_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelHistory" ADD CONSTRAINT "DuelHistory_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelChatMessage" ADD CONSTRAINT "DuelChatMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelChatMessage" ADD CONSTRAINT "DuelChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelSpectator" ADD CONSTRAINT "DuelSpectator_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelSpectator" ADD CONSTRAINT "DuelSpectator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

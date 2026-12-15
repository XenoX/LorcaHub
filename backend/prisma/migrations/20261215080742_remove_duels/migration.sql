/*
  Warnings:

  - You are about to drop the column `duelRoomId` on the `DeckPlayMatch` table. All the data in the column will be lost.
  - You are about to drop the `DuelChatMessage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DuelGameResult` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DuelGameState` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DuelHistory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DuelRoom` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DuelSpectator` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "DuelChatMessage" DROP CONSTRAINT "DuelChatMessage_roomId_fkey";

-- DropForeignKey
ALTER TABLE "DuelChatMessage" DROP CONSTRAINT "DuelChatMessage_senderId_fkey";

-- DropForeignKey
ALTER TABLE "DuelGameResult" DROP CONSTRAINT "DuelGameResult_roomId_fkey";

-- DropForeignKey
ALTER TABLE "DuelGameResult" DROP CONSTRAINT "DuelGameResult_winnerId_fkey";

-- DropForeignKey
ALTER TABLE "DuelGameState" DROP CONSTRAINT "DuelGameState_player1DeckId_fkey";

-- DropForeignKey
ALTER TABLE "DuelGameState" DROP CONSTRAINT "DuelGameState_player2DeckId_fkey";

-- DropForeignKey
ALTER TABLE "DuelGameState" DROP CONSTRAINT "DuelGameState_roomId_fkey";

-- DropForeignKey
ALTER TABLE "DuelHistory" DROP CONSTRAINT "DuelHistory_playerId_fkey";

-- DropForeignKey
ALTER TABLE "DuelHistory" DROP CONSTRAINT "DuelHistory_roomId_fkey";

-- DropForeignKey
ALTER TABLE "DuelRoom" DROP CONSTRAINT "DuelRoom_guestId_fkey";

-- DropForeignKey
ALTER TABLE "DuelRoom" DROP CONSTRAINT "DuelRoom_hostId_fkey";

-- DropForeignKey
ALTER TABLE "DuelRoom" DROP CONSTRAINT "DuelRoom_winnerId_fkey";

-- DropForeignKey
ALTER TABLE "DuelSpectator" DROP CONSTRAINT "DuelSpectator_roomId_fkey";

-- DropForeignKey
ALTER TABLE "DuelSpectator" DROP CONSTRAINT "DuelSpectator_userId_fkey";

-- DropIndex
DROP INDEX "DeckPlayMatch_duelRoomId_idx";

-- AlterTable
ALTER TABLE "DeckPlayMatch" DROP COLUMN "duelRoomId";

-- DropTable
DROP TABLE "DuelChatMessage";

-- DropTable
DROP TABLE "DuelGameResult";

-- DropTable
DROP TABLE "DuelGameState";

-- DropTable
DROP TABLE "DuelHistory";

-- DropTable
DROP TABLE "DuelRoom";

-- DropTable
DROP TABLE "DuelSpectator";

-- DropEnum
DROP TYPE "DuelActionType";

-- DropEnum
DROP TYPE "DuelRoomStatus";

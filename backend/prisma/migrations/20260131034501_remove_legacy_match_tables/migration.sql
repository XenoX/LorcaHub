-- DropForeignKey
ALTER TABLE "GameAction" DROP CONSTRAINT IF EXISTS "GameAction_matchId_fkey";

-- DropForeignKey
ALTER TABLE "Match" DROP CONSTRAINT IF EXISTS "Match_player1Id_fkey";

-- DropForeignKey
ALTER TABLE "Match" DROP CONSTRAINT IF EXISTS "Match_player2Id_fkey";

-- DropForeignKey
ALTER TABLE "MatchHistory" DROP CONSTRAINT IF EXISTS "MatchHistory_matchId_fkey";

-- DropForeignKey
ALTER TABLE "MatchHistory" DROP CONSTRAINT IF EXISTS "MatchHistory_userId_fkey";

-- DropTable
DROP TABLE IF EXISTS "GameAction";

-- DropTable
DROP TABLE IF EXISTS "MatchHistory";

-- DropTable
DROP TABLE IF EXISTS "Match";

-- DropEnum
DROP TYPE IF EXISTS "MatchStatus";

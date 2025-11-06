-- CreateEnum
CREATE TYPE "MatchFormat" AS ENUM ('BO1', 'BO3', 'BO5');

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "matchFormat" "MatchFormat" NOT NULL DEFAULT 'BO3';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MatchResultType" ADD VALUE 'WIN_3_0';
ALTER TYPE "MatchResultType" ADD VALUE 'WIN_3_1';
ALTER TYPE "MatchResultType" ADD VALUE 'WIN_3_2';

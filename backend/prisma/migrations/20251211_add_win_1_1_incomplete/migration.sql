-- Add WIN_1_1_INCOMPLETE to MatchResultType enum for 1-1-0 results in Swiss rounds
ALTER TYPE "MatchResultType" ADD VALUE IF NOT EXISTS 'WIN_1_1_INCOMPLETE';

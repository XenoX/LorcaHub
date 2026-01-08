-- AlterTable: Add roles column as array
ALTER TABLE "TournamentStaff" ADD COLUMN "roles" "TournamentRole"[];

-- Migrate existing data: copy role to roles array
UPDATE "TournamentStaff" SET "roles" = ARRAY["role"];

-- Drop old role column
ALTER TABLE "TournamentStaff" DROP COLUMN "role";

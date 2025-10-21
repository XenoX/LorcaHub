/*
  Warnings:

  - Added the required column `imageUrl` to the `CardTranslation` table without a default value. This is not possible if the table is not empty.

*/
-- Step 1: Add column as nullable
ALTER TABLE "CardTranslation" ADD COLUMN "imageUrl" TEXT;

-- Step 2: Copy imageUrl from parent Card to each translation
UPDATE "CardTranslation" ct
SET "imageUrl" = c."imageUrl"
FROM "Card" c
WHERE ct."cardId" = c.id;

-- Step 3: Make column non-nullable
ALTER TABLE "CardTranslation" ALTER COLUMN "imageUrl" SET NOT NULL;

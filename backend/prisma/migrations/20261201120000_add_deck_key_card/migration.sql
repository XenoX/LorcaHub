-- AlterTable
ALTER TABLE "Deck" ADD COLUMN     "keyCardId" TEXT;

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_keyCardId_fkey" FOREIGN KEY ("keyCardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

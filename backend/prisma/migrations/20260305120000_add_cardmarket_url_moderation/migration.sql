-- CreateEnum
CREATE TYPE "CardMarketUrlChangeStatus" AS ENUM ('PENDING', 'APPROVED', 'REVERTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "cardMarketBanned" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CardMarketUrlChange" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "oldUrl" TEXT,
    "newUrl" TEXT,
    "oldProductId" INTEGER,
    "newProductId" INTEGER,
    "status" "CardMarketUrlChangeStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardMarketUrlChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CardMarketUrlChange_cardId_idx" ON "CardMarketUrlChange"("cardId");

-- CreateIndex
CREATE INDEX "CardMarketUrlChange_userId_idx" ON "CardMarketUrlChange"("userId");

-- CreateIndex
CREATE INDEX "CardMarketUrlChange_status_idx" ON "CardMarketUrlChange"("status");

-- CreateIndex
CREATE INDEX "CardMarketUrlChange_createdAt_idx" ON "CardMarketUrlChange"("createdAt");

-- AddForeignKey
ALTER TABLE "CardMarketUrlChange" ADD CONSTRAINT "CardMarketUrlChange_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardMarketUrlChange" ADD CONSTRAINT "CardMarketUrlChange_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardMarketUrlChange" ADD CONSTRAINT "CardMarketUrlChange_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

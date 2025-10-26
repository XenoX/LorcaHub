-- AlterTable
ALTER TABLE "Card" ADD COLUMN     "cardMarketProductId" INTEGER;

-- CreateTable
CREATE TABLE "CardMarketPrice" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "productId" INTEGER NOT NULL,
    "sell" DECIMAL(10,2),
    "low" DECIMAL(10,2),
    "lowExPlus" DECIMAL(10,2),
    "lowFoil" DECIMAL(10,2),
    "avg" DECIMAL(10,2),
    "trend" DECIMAL(10,2),
    "trendFoil" DECIMAL(10,2),
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardMarketPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CardMarketPrice_cardId_idx" ON "CardMarketPrice"("cardId");

-- CreateIndex
CREATE INDEX "CardMarketPrice_language_idx" ON "CardMarketPrice"("language");

-- CreateIndex
CREATE UNIQUE INDEX "CardMarketPrice_cardId_language_key" ON "CardMarketPrice"("cardId", "language");

-- AddForeignKey
ALTER TABLE "CardMarketPrice" ADD CONSTRAINT "CardMarketPrice_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

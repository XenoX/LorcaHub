-- CreateEnum
CREATE TYPE "ErrataTextType" AS ENUM ('NAME', 'CLASSIFICATION', 'EFFECT', 'ABILITY', 'KEYWORD_REMINDER', 'LORE_VALUE', 'FLAVOR_TEXT', 'OTHER');

-- CreateTable
CREATE TABLE "Errata" (
    "id" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "textType" "ErrataTextType" NOT NULL,
    "originalText" TEXT NOT NULL,
    "correctedText" TEXT NOT NULL,
    "isOfficial" BOOLEAN NOT NULL DEFAULT true,
    "gameplayImpact" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Errata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErrataCard" (
    "id" TEXT NOT NULL,
    "errataId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,

    CONSTRAINT "ErrataCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Errata_language_idx" ON "Errata"("language");

-- CreateIndex
CREATE INDEX "Errata_textType_idx" ON "Errata"("textType");

-- CreateIndex
CREATE INDEX "ErrataCard_errataId_idx" ON "ErrataCard"("errataId");

-- CreateIndex
CREATE INDEX "ErrataCard_cardId_idx" ON "ErrataCard"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "ErrataCard_errataId_cardId_key" ON "ErrataCard"("errataId", "cardId");

-- AddForeignKey
ALTER TABLE "ErrataCard" ADD CONSTRAINT "ErrataCard_errataId_fkey" FOREIGN KEY ("errataId") REFERENCES "Errata"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ErrataCard" ADD CONSTRAINT "ErrataCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;


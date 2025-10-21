-- CreateTable
CREATE TABLE "UserCardCollection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "foilQuantity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCardCollection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserCardCollection_userId_idx" ON "UserCardCollection"("userId");

-- CreateIndex
CREATE INDEX "UserCardCollection_cardId_idx" ON "UserCardCollection"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCardCollection_userId_cardId_key" ON "UserCardCollection"("userId", "cardId");

-- AddForeignKey
ALTER TABLE "UserCardCollection" ADD CONSTRAINT "UserCardCollection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCardCollection" ADD CONSTRAINT "UserCardCollection_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

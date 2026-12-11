-- CreateTable
CREATE TABLE "DeckFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT,
    "teamId" TEXT,
    "createdById" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckFolderItem" (
    "id" TEXT NOT NULL,
    "folderId" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeckFolderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeckFolder_userId_idx" ON "DeckFolder"("userId");

-- CreateIndex
CREATE INDEX "DeckFolder_teamId_idx" ON "DeckFolder"("teamId");

-- CreateIndex
CREATE INDEX "DeckFolderItem_deckId_idx" ON "DeckFolderItem"("deckId");

-- CreateIndex
CREATE UNIQUE INDEX "DeckFolderItem_folderId_deckId_key" ON "DeckFolderItem"("folderId", "deckId");

-- AddForeignKey
ALTER TABLE "DeckFolder" ADD CONSTRAINT "DeckFolder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckFolder" ADD CONSTRAINT "DeckFolder_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckFolderItem" ADD CONSTRAINT "DeckFolderItem_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "DeckFolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckFolderItem" ADD CONSTRAINT "DeckFolderItem_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;


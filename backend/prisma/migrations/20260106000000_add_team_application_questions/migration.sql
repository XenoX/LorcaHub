-- CreateTable
CREATE TABLE "TeamApplicationQuestion" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamApplicationQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamApplicationAnswer" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamApplicationAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeamApplicationQuestion_teamId_order_idx" ON "TeamApplicationQuestion"("teamId", "order");

-- CreateIndex
CREATE INDEX "TeamApplicationAnswer_applicationId_idx" ON "TeamApplicationAnswer"("applicationId");

-- CreateIndex
CREATE INDEX "TeamApplicationAnswer_questionId_idx" ON "TeamApplicationAnswer"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamApplicationAnswer_applicationId_questionId_key" ON "TeamApplicationAnswer"("applicationId", "questionId");

-- AddForeignKey
ALTER TABLE "TeamApplicationQuestion" ADD CONSTRAINT "TeamApplicationQuestion_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplicationAnswer" ADD CONSTRAINT "TeamApplicationAnswer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "TeamApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplicationAnswer" ADD CONSTRAINT "TeamApplicationAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "TeamApplicationQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

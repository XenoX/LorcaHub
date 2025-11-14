-- CreateTable
CREATE TABLE "Ability" (
    "id" TEXT NOT NULL,
    "keyEn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AbilityTranslation" (
    "id" TEXT NOT NULL,
    "abilityId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "AbilityTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subtype" (
    "id" TEXT NOT NULL,
    "keyEn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subtype_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubtypeTranslation" (
    "id" TEXT NOT NULL,
    "subtypeId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "SubtypeTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ability_keyEn_key" ON "Ability"("keyEn");

-- CreateIndex
CREATE INDEX "AbilityTranslation_language_idx" ON "AbilityTranslation"("language");

-- CreateIndex
CREATE INDEX "AbilityTranslation_name_idx" ON "AbilityTranslation"("name");

-- CreateIndex
CREATE UNIQUE INDEX "AbilityTranslation_abilityId_language_key" ON "AbilityTranslation"("abilityId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "Subtype_keyEn_key" ON "Subtype"("keyEn");

-- CreateIndex
CREATE INDEX "SubtypeTranslation_language_idx" ON "SubtypeTranslation"("language");

-- CreateIndex
CREATE INDEX "SubtypeTranslation_name_idx" ON "SubtypeTranslation"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SubtypeTranslation_subtypeId_language_key" ON "SubtypeTranslation"("subtypeId", "language");

-- AddForeignKey
ALTER TABLE "AbilityTranslation" ADD CONSTRAINT "AbilityTranslation_abilityId_fkey" FOREIGN KEY ("abilityId") REFERENCES "Ability"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubtypeTranslation" ADD CONSTRAINT "SubtypeTranslation_subtypeId_fkey" FOREIGN KEY ("subtypeId") REFERENCES "Subtype"("id") ON DELETE CASCADE ON UPDATE CASCADE;

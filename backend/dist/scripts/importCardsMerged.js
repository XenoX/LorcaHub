#!/usr/bin/env tsx
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.importMergedData = importMergedData;
const client_1 = require("@prisma/client");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const CardDataMerger_1 = require("../services/cards/CardDataMerger");
const cardDataNormalizers_1 = require("../utils/cardDataNormalizers");
// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
    ? '.env.production'
    : process.env.NODE_ENV === 'staging'
        ? '.env.staging'
        : '.env';
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), envFile) });
// Create a dedicated Prisma instance for import with minimal logging
const prisma = new client_1.PrismaClient({
    log: ['error'], // Only log errors, not queries
});
const LANGUAGES = ['en', 'fr', 'de', 'it'];
// ============================================
// Import Sets with Merged Data
// ============================================
async function importMergedSets(allLanguagesOfficial, allLanguagesLorcana) {
    console.log('📚 Importing sets with merged data...');
    const enOfficialSets = allLanguagesOfficial['en'].card_sets;
    const enLorcanaSets = allLanguagesLorcana['en'].sets;
    let importedCount = 0;
    for (const officialSet of enOfficialSets) {
        try {
            const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(officialSet.id);
            // Skip gateway sets
            if (setCode.toLowerCase().startsWith('gateway')) {
                console.log(`⏭️  Skipping gateway set: ${setCode}`);
                continue;
            }
            // Map official setCode to LorcanaJSON format (quest1 → Q1)
            const lorcanaSetCode = (0, cardDataNormalizers_1.mapOfficialToLorcanaSetCode)(setCode);
            const lorcanaSet = enLorcanaSets[lorcanaSetCode] || null;
            // Merge set data
            const mergedSet = (0, CardDataMerger_1.mergeSetData)(officialSet, lorcanaSet);
            // Upsert set
            const upsertedSet = await prisma.set.upsert({
                where: { setCode: mergedSet.setCode },
                update: {
                    number: mergedSet.number,
                    type: mergedSet.type,
                    releaseDate: mergedSet.releaseDate,
                    prereleaseDate: mergedSet.prereleaseDate,
                    hasAllCards: mergedSet.hasAllCards,
                    coreAllowed: mergedSet.coreAllowed,
                    infinityAllowed: mergedSet.infinityAllowed,
                },
                create: {
                    number: mergedSet.number,
                    setCode: mergedSet.setCode,
                    type: mergedSet.type,
                    releaseDate: mergedSet.releaseDate,
                    prereleaseDate: mergedSet.prereleaseDate,
                    hasAllCards: mergedSet.hasAllCards,
                    coreAllowed: mergedSet.coreAllowed,
                    infinityAllowed: mergedSet.infinityAllowed,
                },
            });
            // Upsert translations for each language
            for (const lang of LANGUAGES) {
                const langOfficialSet = allLanguagesOfficial[lang].card_sets.find((s) => (0, cardDataNormalizers_1.normalizeSetCode)(s.id) === setCode);
                const langLorcanaSet = allLanguagesLorcana[lang]?.sets?.[lorcanaSetCode];
                if (langOfficialSet) {
                    await prisma.setTranslation.upsert({
                        where: {
                            setId_language: {
                                setId: upsertedSet.id,
                                language: lang,
                            },
                        },
                        update: {
                            name: langLorcanaSet?.name || langOfficialSet.name,
                        },
                        create: {
                            setId: upsertedSet.id,
                            language: lang,
                            name: langLorcanaSet?.name || langOfficialSet.name,
                        },
                    });
                }
            }
            importedCount++;
        }
        catch (error) {
            console.error(`❌ Error importing set ${officialSet.id}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} sets with merged data`);
}
// ============================================
// Import Cards with Merged Data
// ============================================
async function importMergedCardsFromCategory(category, officialCards, lorcanaCards, allLanguagesOfficial, allLanguagesLorcana) {
    console.log(`\n📦 Importing ${officialCards.length} ${category} with merged data...`);
    let importedCount = 0;
    let enrichedCount = 0; // Cards enriched with LorcanaJSON data
    for (const officialCard of officialCards) {
        try {
            // Skip cards without any sets
            if (!officialCard.card_sets || officialCard.card_sets.length === 0) {
                console.warn(`⚠️  Card ${officialCard.culture_invariant_id} has no sets, skipping...`);
                continue;
            }
            // Find corresponding LorcanaJSON card (only once per card)
            const lorcanaCard = (0, CardDataMerger_1.findLorcanaCardById)(lorcanaCards, officialCard.culture_invariant_id);
            if (lorcanaCard) {
                enrichedCount++;
            }
            // Loop through ALL sets this card belongs to
            // Deduplicate card_sets to avoid creating duplicates if API has duplicates
            const uniqueCardSets = [...new Set(officialCard.card_sets)];
            for (const rawSetCode of uniqueCardSets) {
                const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(rawSetCode);
                // Skip invalid set codes
                if (!setCode) {
                    console.warn(`⚠️  Card ${officialCard.culture_invariant_id} has invalid set code ${rawSetCode}, skipping...`);
                    continue;
                }
                // Skip gateway sets
                if (setCode.toLowerCase().startsWith('gateway')) {
                    continue;
                }
                // Find sets from both sources
                const officialSet = allLanguagesOfficial['en'].card_sets.find((s) => (0, cardDataNormalizers_1.normalizeSetCode)(s.id) === setCode);
                // Map official setCode to LorcanaJSON format (quest1 → Q1)
                const lorcanaSetCode = (0, cardDataNormalizers_1.mapOfficialToLorcanaSetCode)(setCode);
                const lorcanaSet = allLanguagesLorcana['en'].sets?.[lorcanaSetCode] || null;
                if (!officialSet) {
                    console.warn(`⚠️  Set ${setCode} not found in official API`);
                    continue;
                }
                // Merge card data from both sources
                const mergedCard = (0, CardDataMerger_1.mergeCardData)(officialCard, lorcanaCard, category, officialSet, lorcanaSet, allLanguagesOfficial, allLanguagesLorcana);
                // Override setCode with the current set in the loop
                mergedCard.setCode = setCode;
                // Check if card exists (by setCode, number, variant)
                const existingCard = await prisma.card.findFirst({
                    where: {
                        setCode: mergedCard.setCode,
                        number: mergedCard.number,
                        variant: mergedCard.variant,
                    },
                });
                let upsertedCard;
                if (existingCard) {
                    // Update existing card
                    upsertedCard = await prisma.card.update({
                        where: { id: existingCard.id },
                        data: {
                            globalId: mergedCard.globalId,
                            type: mergedCard.type,
                            cost: mergedCard.cost,
                            inkwell: mergedCard.inkwell,
                            colors: mergedCard.colors,
                            strength: mergedCard.strength,
                            willpower: mergedCard.willpower,
                            lore: mergedCard.lore,
                            moveCost: mergedCard.moveCost,
                            rarity: mergedCard.rarity,
                            imageUrl: mergedCard.imageUrl,
                            imageFoilUrl: mergedCard.imageFoilUrl,
                            cardMarketUrl: mergedCard.cardMarketUrl,
                            coreAllowed: mergedCard.coreAllowed,
                            infinityAllowed: mergedCard.infinityAllowed,
                            subtypes: mergedCard.subtypes,
                            artists: mergedCard.artists,
                        },
                    });
                }
                else {
                    // Create new card
                    upsertedCard = await prisma.card.create({
                        data: {
                            globalId: mergedCard.globalId,
                            setCode: mergedCard.setCode,
                            number: mergedCard.number,
                            variant: mergedCard.variant,
                            type: mergedCard.type,
                            cost: mergedCard.cost,
                            inkwell: mergedCard.inkwell,
                            colors: mergedCard.colors,
                            strength: mergedCard.strength,
                            willpower: mergedCard.willpower,
                            lore: mergedCard.lore,
                            moveCost: mergedCard.moveCost,
                            rarity: mergedCard.rarity,
                            imageUrl: mergedCard.imageUrl,
                            imageFoilUrl: mergedCard.imageFoilUrl,
                            cardMarketUrl: mergedCard.cardMarketUrl,
                            coreAllowed: mergedCard.coreAllowed,
                            infinityAllowed: mergedCard.infinityAllowed,
                            subtypes: mergedCard.subtypes,
                            artists: mergedCard.artists,
                        },
                    });
                }
                // Upsert translations for all languages
                for (const lang of LANGUAGES) {
                    const translation = mergedCard.translations[lang];
                    if (translation) {
                        await prisma.cardTranslation.upsert({
                            where: {
                                cardId_language: {
                                    cardId: upsertedCard.id,
                                    language: lang,
                                },
                            },
                            update: {
                                name: translation.name,
                                version: translation.version,
                                fullName: translation.fullName,
                                text: translation.text,
                                flavorText: translation.flavorText,
                                imageUrl: translation.imageUrl,
                                story: translation.story,
                                cardIdentifier: translation.cardIdentifier,
                                thumbnailUrl: translation.thumbnailUrl,
                                abilities: translation.abilities,
                                keywordAbilities: translation.keywordAbilities,
                            },
                            create: {
                                cardId: upsertedCard.id,
                                language: lang,
                                name: translation.name,
                                version: translation.version,
                                fullName: translation.fullName,
                                text: translation.text,
                                flavorText: translation.flavorText,
                                imageUrl: translation.imageUrl,
                                story: translation.story,
                                cardIdentifier: translation.cardIdentifier,
                                thumbnailUrl: translation.thumbnailUrl,
                                abilities: translation.abilities,
                                keywordAbilities: translation.keywordAbilities,
                            },
                        });
                    }
                }
                importedCount++;
                if (importedCount % 50 === 0) {
                    console.log(`⏳ Upserted ${importedCount} ${category} entries (${enrichedCount} unique cards enriched with LorcanaJSON)...`);
                }
            } // End of inner loop (for each set)
        }
        catch (error) {
            console.error(`❌ Error importing card ${officialCard.culture_invariant_id}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} ${category} entries across all sets (${enrichedCount} unique cards enriched with LorcanaJSON data)`);
}
// ============================================
// Main Import Function
// ============================================
async function importMergedData() {
    try {
        console.log('🚀 Starting merged import from Official API + LorcanaJSON...\n');
        // Fetch all data from both sources
        console.log('📥 Fetching data from all sources...');
        const allLanguagesOfficial = {};
        const allLanguagesLorcana = {};
        for (const lang of LANGUAGES) {
            console.log(`  - Fetching ${lang.toUpperCase()} from Official API...`);
            allLanguagesOfficial[lang] = await (0, CardDataMerger_1.fetchOfficialCatalog)(lang);
            console.log(`  - Fetching ${lang.toUpperCase()} from LorcanaJSON...`);
            allLanguagesLorcana[lang] = await (0, CardDataMerger_1.fetchLorcanaJson)(lang);
        }
        console.log('✅ All data fetched successfully\n');
        // Import sets with merged data
        await importMergedSets(allLanguagesOfficial, allLanguagesLorcana);
        // Import cards by category (using Official API as base)
        const enOfficialCatalog = allLanguagesOfficial['en'];
        const enLorcanaCards = allLanguagesLorcana['en'].cards;
        const categories = ['characters', 'actions', 'items', 'locations'];
        let totalCards = 0;
        for (const category of categories) {
            const officialCards = enOfficialCatalog.cards[category] || [];
            if (officialCards.length > 0) {
                await importMergedCardsFromCategory(category, officialCards, enLorcanaCards, allLanguagesOfficial, allLanguagesLorcana);
                totalCards += officialCards.length;
            }
        }
        console.log(`\n🎉 Merged import completed successfully!`);
        console.log(`📊 Total cards processed: ${totalCards}`);
        console.log(`💡 Cards enriched with LorcanaJSON data where available`);
        console.log(`🖼️  Image priority: LorcanaJSON > Official detail > Thumbnail`);
    }
    catch (error) {
        console.error('\n❌ Merged import failed:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Run import if called directly
if (require.main === module) {
    importMergedData();
}
//# sourceMappingURL=importCardsMerged.js.map
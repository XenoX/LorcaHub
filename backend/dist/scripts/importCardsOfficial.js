#!/usr/bin/env tsx
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.importFromOfficialAPI = importFromOfficialAPI;
const axios_1 = __importDefault(require("axios"));
const client_1 = require("@prisma/client");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const cardDataNormalizers_1 = require("../utils/cardDataNormalizers");
const ImageSelector_1 = require("../services/cards/ImageSelector");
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
const OFFICIAL_API_BASE = 'https://api.lorcana.ravensburger.com/v3/catalog';
const LANGUAGES = ['en', 'fr', 'de', 'it'];
// ============================================
// Fetch Functions
// ============================================
async function fetchOfficialCatalog(language) {
    const url = `${OFFICIAL_API_BASE}/${language}`;
    console.log(`📥 Fetching ${language.toUpperCase()} data from ${url}...`);
    const response = await axios_1.default.get(url);
    return response.data;
}
// ============================================
// Import Sets
// ============================================
async function importSets() {
    console.log('📚 Importing sets from Official API...');
    // Fetch sets from all languages
    const setsData = {};
    for (const lang of LANGUAGES) {
        const catalog = await fetchOfficialCatalog(lang);
        setsData[lang] = catalog.card_sets;
    }
    // Use English as base
    const enSets = setsData['en'];
    let importedCount = 0;
    for (const setInfo of enSets) {
        try {
            const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(setInfo.id);
            // Skip gateway sets
            if (setCode.toLowerCase().startsWith('gateway')) {
                console.log(`⏭️  Skipping gateway set: ${setCode}`);
                continue;
            }
            // Official API doesn't provide release dates or format legality at set level
            // We'll set default values and let cards override format legality
            const setType = setInfo.type.toLowerCase();
            // Upsert set
            const upsertedSet = await prisma.set.upsert({
                where: { setCode },
                update: {
                    number: setInfo.sort_number,
                    type: setType,
                    // Keep existing dates if they exist (from LorcanaJSON import)
                    // Don't override with null
                },
                create: {
                    number: setInfo.sort_number,
                    setCode,
                    type: setType,
                    releaseDate: null, // Not provided by official API
                    prereleaseDate: null,
                    hasAllCards: true, // Default assumption
                    coreAllowed: true, // Will be determined by card-level data
                    infinityAllowed: true,
                },
            });
            // Upsert translations for each language
            for (const lang of LANGUAGES) {
                const langSet = setsData[lang].find(s => (0, cardDataNormalizers_1.normalizeSetCode)(s.id) === setCode);
                if (langSet) {
                    await prisma.setTranslation.upsert({
                        where: {
                            setId_language: {
                                setId: upsertedSet.id,
                                language: lang,
                            },
                        },
                        update: {
                            name: langSet.name,
                        },
                        create: {
                            setId: upsertedSet.id,
                            language: lang,
                            name: langSet.name,
                        },
                    });
                }
            }
            importedCount++;
        }
        catch (error) {
            console.error(`❌ Error importing set ${setInfo.id}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} sets from Official API`);
}
// ============================================
// Import Cards
// ============================================
async function importCardsFromCategory(category, cards, allLanguagesData) {
    console.log(`\n📦 Importing ${cards.length} ${category}...`);
    let importedCount = 0;
    for (const enCard of cards) {
        try {
            // Skip cards without any sets
            if (!enCard.card_sets || enCard.card_sets.length === 0) {
                console.warn(`⚠️  Card ${enCard.culture_invariant_id} has no sets, skipping...`);
                continue;
            }
            const cardType = (0, cardDataNormalizers_1.deriveCardType)(category);
            const rarity = (0, cardDataNormalizers_1.deriveCardRarity)(enCard.rarity);
            const colors = (0, cardDataNormalizers_1.sortColors)((0, cardDataNormalizers_1.normalizeColors)(enCard.magic_ink_colors.map(cardDataNormalizers_1.normalizeColor)));
            const artists = (0, cardDataNormalizers_1.splitArtists)(enCard.author || '');
            const subtypes = (0, cardDataNormalizers_1.normalizeSubtypes)(enCard.subtypes);
            // Get best image (official API only for now, no lorcanajson in this script)
            const imageSelection = (0, ImageSelector_1.selectBestImage)({
                lorcanaJsonImageUrl: null,
                officialDetailImageUrl: enCard.variants?.[0]?.detail_image_url || null,
                officialThumbnailUrl: enCard.thumbnail_url || null,
            });
            // Derive format legality from set_rotation_state
            const coreAllowed = (0, cardDataNormalizers_1.deriveCoreAllowed)(enCard.set_rotation_state);
            const infinityAllowed = (0, cardDataNormalizers_1.deriveInfinityAllowed)(enCard.set_rotation_state);
            // Extract card number and variant from card_identifier
            // Regular: "2/204 EN 1" → { number: 2, variant: null }
            // Promo: "8/C1 EN 1" → { number: 8, variant: "c1" }
            const cardInfo = (0, cardDataNormalizers_1.extractCardNumberAndVariant)(enCard.card_identifier);
            const cardNumber = cardInfo?.number ?? enCard.sort_number ?? 0;
            const cardVariant = cardInfo?.variant ?? null;
            // Loop through ALL sets this card belongs to
            // Deduplicate card_sets to avoid creating duplicates if API has duplicates
            const uniqueCardSets = [...new Set(enCard.card_sets)];
            for (const rawSetCode of uniqueCardSets) {
                const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(rawSetCode);
                // Skip invalid set codes
                if (!setCode) {
                    console.warn(`⚠️  Card ${enCard.culture_invariant_id} has invalid set code ${rawSetCode}, skipping...`);
                    continue;
                }
                // Skip gateway sets
                if (setCode.toLowerCase().startsWith('gateway')) {
                    continue;
                }
                // Skip quest sets for non-SPECIAL cards (reprints)
                // Only import SPECIAL rarity cards from Quest sets (Q1, Q2, etc.)
                if (setCode.toLowerCase().startsWith('q') && rarity !== 'SPECIAL') {
                    continue;
                }
                // Check if card exists (by setCode, number, variant)
                const existingCard = await prisma.card.findFirst({
                    where: {
                        setCode: setCode,
                        number: cardNumber,
                        variant: cardVariant,
                    },
                });
                let upsertedCard;
                if (existingCard) {
                    // Update existing card
                    upsertedCard = await prisma.card.update({
                        where: { id: existingCard.id },
                        data: {
                            globalId: enCard.culture_invariant_id,
                            type: cardType,
                            cost: enCard.ink_cost,
                            inkwell: enCard.ink_convertible ?? false,
                            colors,
                            strength: enCard.strength ?? null,
                            willpower: enCard.willpower ?? null,
                            lore: enCard.quest_value ?? null,
                            moveCost: enCard.move_cost ?? null,
                            rarity,
                            imageUrl: imageSelection.imageUrl || '',
                            imageFoilUrl: imageSelection.imageFoilUrl,
                            cardMarketUrl: null, // Not provided by official API
                            coreAllowed,
                            infinityAllowed,
                            subtypes,
                            artists,
                        },
                    });
                }
                else {
                    // Create new card
                    upsertedCard = await prisma.card.create({
                        data: {
                            globalId: enCard.culture_invariant_id,
                            setCode,
                            number: cardNumber,
                            variant: cardVariant,
                            type: cardType,
                            cost: enCard.ink_cost,
                            inkwell: enCard.ink_convertible ?? false,
                            colors,
                            strength: enCard.strength ?? null,
                            willpower: enCard.willpower ?? null,
                            lore: enCard.quest_value ?? null,
                            moveCost: enCard.move_cost ?? null,
                            rarity,
                            imageUrl: imageSelection.imageUrl || '',
                            imageFoilUrl: imageSelection.imageFoilUrl,
                            cardMarketUrl: null,
                            coreAllowed,
                            infinityAllowed,
                            subtypes,
                            artists,
                        },
                    });
                }
                // Import translations for all languages
                for (const lang of LANGUAGES) {
                    const langCatalog = allLanguagesData[lang];
                    const langCards = langCatalog.cards[category] || [];
                    const langCard = langCards.find(c => c.culture_invariant_id === enCard.culture_invariant_id);
                    if (langCard) {
                        const fullName = (0, cardDataNormalizers_1.constructFullName)(langCard.name, langCard.subtitle);
                        const story = (0, cardDataNormalizers_1.extractStory)(langCard.searchable_keywords || []);
                        // Get language-specific image
                        const langImageSelection = (0, ImageSelector_1.selectBestImage)({
                            lorcanaJsonImageUrl: null,
                            officialDetailImageUrl: langCard.variants?.[0]?.detail_image_url || null,
                            officialThumbnailUrl: langCard.thumbnail_url || null,
                        });
                        await prisma.cardTranslation.upsert({
                            where: {
                                cardId_language: {
                                    cardId: upsertedCard.id,
                                    language: lang,
                                },
                            },
                            update: {
                                name: langCard.name,
                                version: langCard.subtitle || null,
                                fullName,
                                text: langCard.rules_text || '',
                                flavorText: langCard.flavor_text || null,
                                imageUrl: langImageSelection.imageUrl || '',
                                story,
                                cardIdentifier: langCard.card_identifier || null,
                                thumbnailUrl: langImageSelection.thumbnailUrl,
                                abilities: [], // Official API doesn't provide structured abilities
                                keywordAbilities: [], // Would need to parse from rules_text
                            },
                            create: {
                                cardId: upsertedCard.id,
                                language: lang,
                                name: langCard.name,
                                version: langCard.subtitle || null,
                                fullName,
                                text: langCard.rules_text || '',
                                flavorText: langCard.flavor_text || null,
                                imageUrl: langImageSelection.imageUrl || '',
                                story,
                                cardIdentifier: langCard.card_identifier || null,
                                thumbnailUrl: langImageSelection.thumbnailUrl,
                                abilities: [],
                                keywordAbilities: [],
                            },
                        });
                    }
                }
                importedCount++;
                if (importedCount % 50 === 0) {
                    console.log(`⏳ Upserted ${importedCount} ${category} entries...`);
                }
            } // End of inner loop (for each set)
        }
        catch (error) {
            console.error(`❌ Error importing card ${enCard.culture_invariant_id}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} ${category} entries across all sets`);
}
async function importCards() {
    console.log('🃏 Importing cards from Official API...');
    // Fetch all languages
    const allLanguagesData = {};
    for (const lang of LANGUAGES) {
        allLanguagesData[lang] = await fetchOfficialCatalog(lang);
    }
    // Use English as base
    const enCatalog = allLanguagesData['en'];
    // Import cards by category
    const categories = ['characters', 'actions', 'items', 'locations'];
    for (const category of categories) {
        const cards = enCatalog.cards[category] || [];
        if (cards.length > 0) {
            await importCardsFromCategory(category, cards, allLanguagesData);
        }
    }
    console.log('\n🎉 Card import from Official API completed successfully!');
}
// ============================================
// Main Import Function
// ============================================
async function importFromOfficialAPI() {
    try {
        console.log('🚀 Starting import from Official Ravensburger Lorcana API...\n');
        // Import sets first
        await importSets();
        // Import cards
        await importCards();
        console.log('\n✅ Import completed successfully!');
    }
    catch (error) {
        console.error('\n❌ Import failed:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Run import if called directly
if (require.main === module) {
    importFromOfficialAPI();
}
//# sourceMappingURL=importCardsOfficial.js.map
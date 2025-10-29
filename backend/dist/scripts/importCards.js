"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const client_1 = require("@prisma/client");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const commander_1 = require("commander");
const importCardsMerged_1 = require("./importCardsMerged");
const importCardsOfficial_1 = require("./importCardsOfficial");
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
const LORCANA_JSON_URLS = {
    en: 'https://lorcanajson.org/files/current/en/allCards.json',
    fr: 'https://lorcanajson.org/files/current/fr/allCards.json',
    de: 'https://lorcanajson.org/files/current/de/allCards.json',
    it: 'https://lorcanajson.org/files/current/it/allCards.json',
};
const cardTypeMap = {
    Character: 'CHARACTER',
    Action: 'ACTION',
    Item: 'ITEM',
    Location: 'LOCATION',
};
const cardRarityMap = {
    Common: 'COMMON',
    Uncommon: 'UNCOMMON',
    Rare: 'RARE',
    'Super Rare': 'SUPER_RARE',
    Legendary: 'LEGENDARY',
    Epic: 'EPIC',
    Enchanted: 'ENCHANTED',
    Iconic: 'ICONIC',
    Special: 'SPECIAL',
};
// Helper function to normalize colors to array
function normalizeColors(color) {
    if (!color)
        return [];
    if (Array.isArray(color))
        return color;
    // Handle bi-color format: "Amber-Steel" → ["Amber", "Steel"]
    if (color.includes('-')) {
        return color.split('-');
    }
    return [color];
}
// Helper function to get variant value
// If promoGrouping is present, use it (e.g., "P1" → "p1")
// Otherwise, use variant field if present
// Returns empty string for normal cards (since variant is now non-nullable)
function getVariant(card) {
    // If promoGrouping is present, use it (for SPECIAL, ENCHANTED, etc.)
    if (card.promoGrouping) {
        // Convert "P1" to "p1" for consistency
        return card.promoGrouping.toLowerCase();
    }
    return card.variant || '';
}
// Helper function to extract ability texts from ability objects
function extractAbilityTexts(abilities) {
    if (!abilities || !Array.isArray(abilities)) {
        return [];
    }
    return abilities
        .map(ability => ability.fullText || ability.effect || '')
        .filter(text => text.trim() !== '');
}
async function fetchData(language) {
    const url = LORCANA_JSON_URLS[language];
    if (!url) {
        throw new Error(`Unsupported language: ${language}`);
    }
    console.log(`📥 Fetching ${language.toUpperCase()} data from ${url}...`);
    const response = await axios_1.default.get(url);
    return response.data;
}
async function fetchCards(language) {
    const data = await fetchData(language);
    return data.cards || [];
}
async function importSets() {
    console.log('📚 Importing sets...');
    // Import sets from all languages
    const languages = ['en', 'fr', 'de', 'it'];
    const setsData = {};
    // Fetch sets from all languages
    for (const lang of languages) {
        const data = await fetchData(lang);
        setsData[lang] = data.sets;
    }
    // Use English as base
    const enSets = setsData['en'];
    let importedCount = 0;
    for (const [setCode, setInfo] of Object.entries(enSets)) {
        // Skip gateway sets
        if (setCode.toLowerCase().startsWith('gateway')) {
            console.log(`⏭️  Skipping gateway set: ${setCode}`);
            continue;
        }
        try {
            // Parse dates
            const releaseDate = setInfo.releaseDate ? new Date(setInfo.releaseDate) : null;
            const prereleaseDate = setInfo.prereleaseDate ? new Date(setInfo.prereleaseDate) : null;
            // Upsert set (update if exists, create if not)
            const upsertedSet = await prisma.set.upsert({
                where: { setCode },
                update: {
                    number: setInfo.number,
                    type: setInfo.type,
                    releaseDate,
                    prereleaseDate,
                    hasAllCards: setInfo.hasAllCards,
                    coreAllowed: setInfo.allowedInFormats?.Core?.allowed ?? true,
                    infinityAllowed: setInfo.allowedInFormats?.Infinity?.allowed ?? true,
                },
                create: {
                    number: setInfo.number,
                    setCode,
                    type: setInfo.type,
                    releaseDate,
                    prereleaseDate,
                    hasAllCards: setInfo.hasAllCards,
                    coreAllowed: setInfo.allowedInFormats?.Core?.allowed ?? true,
                    infinityAllowed: setInfo.allowedInFormats?.Infinity?.allowed ?? true,
                },
            });
            // Upsert translations for each language
            for (const lang of languages) {
                const langSetInfo = setsData[lang]?.[setCode];
                await prisma.setTranslation.upsert({
                    where: {
                        setId_language: {
                            setId: upsertedSet.id,
                            language: lang,
                        },
                    },
                    update: {
                        name: langSetInfo?.name || setInfo.name,
                    },
                    create: {
                        setId: upsertedSet.id,
                        language: lang,
                        name: langSetInfo?.name || setInfo.name,
                    },
                });
            }
            importedCount++;
        }
        catch (error) {
            console.error(`❌ Error importing set ${setCode}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} sets (inserted or updated)`);
}
async function importCards() {
    try {
        console.log('🚀 Starting card import...');
        // Import sets first
        await importSets();
        // Fetch English cards first (as base)
        const enCards = await fetchCards('en');
        console.log(`✅ Fetched ${enCards.length} English cards`);
        // Import cards and English translations
        let importedCount = 0;
        for (const card of enCards) {
            // Skip gateway cards
            if (card.setCode.toLowerCase().startsWith('gateway')) {
                continue;
            }
            try {
                const cardNumber = typeof card.number === 'number' ? card.number : parseInt(card.number, 10);
                const cardVariant = getVariant(card);
                // Upsert card using the composite unique key (setCode, number, variant)
                // This replaces the old globalId-based approach
                const upsertedCard = await prisma.card.upsert({
                    where: {
                        setCode_number_variant: {
                            setCode: card.setCode,
                            number: cardNumber,
                            variant: cardVariant,
                        },
                    },
                    update: {
                        globalId: card.id,
                        type: cardTypeMap[card.type] || 'CHARACTER',
                        cost: card.cost,
                        inkwell: card.inkwell,
                        colors: normalizeColors(card.color),
                        strength: card.strength || null,
                        willpower: card.willpower || null,
                        lore: card.lore || null,
                        moveCost: card.moveCost || null,
                        rarity: cardRarityMap[card.rarity] || 'COMMON',
                        imageUrl: card.images.full,
                        imageFoilUrl: card.images.foil || null,
                        cardMarketUrl: card.externalLinks?.cardmarketUrl || null,
                        coreAllowed: card.allowedInFormats?.Core?.allowed ?? true,
                        infinityAllowed: card.allowedInFormats?.Infinity?.allowed ?? true,
                        subtypes: card.subtypes || [],
                        artists: card.artists || [],
                    },
                    create: {
                        globalId: card.id,
                        setCode: card.setCode,
                        number: cardNumber,
                        variant: cardVariant,
                        type: cardTypeMap[card.type] || 'CHARACTER',
                        cost: card.cost,
                        inkwell: card.inkwell,
                        colors: normalizeColors(card.color),
                        strength: card.strength || null,
                        willpower: card.willpower || null,
                        lore: card.lore || null,
                        moveCost: card.moveCost || null,
                        rarity: cardRarityMap[card.rarity] || 'COMMON',
                        imageUrl: card.images.full,
                        imageFoilUrl: card.images.foil || null,
                        cardMarketUrl: card.externalLinks?.cardmarketUrl || null,
                        coreAllowed: card.allowedInFormats?.Core?.allowed ?? true,
                        infinityAllowed: card.allowedInFormats?.Infinity?.allowed ?? true,
                        subtypes: card.subtypes || [],
                        artists: card.artists || [],
                    },
                });
                // Upsert English translation
                await prisma.cardTranslation.upsert({
                    where: {
                        cardId_language: {
                            cardId: upsertedCard.id,
                            language: 'en',
                        },
                    },
                    update: {
                        name: card.name,
                        version: card.version || null,
                        fullName: card.fullName,
                        text: card.fullText || '',
                        flavorText: card.flavorText || null,
                        imageUrl: card.images.full,
                        story: card.story || null,
                        abilities: extractAbilityTexts(card.abilities),
                        keywordAbilities: card.keywordAbilities || [],
                    },
                    create: {
                        cardId: upsertedCard.id,
                        language: 'en',
                        name: card.name,
                        version: card.version || null,
                        fullName: card.fullName,
                        text: card.fullText || '',
                        flavorText: card.flavorText || null,
                        imageUrl: card.images.full,
                        story: card.story || null,
                        abilities: extractAbilityTexts(card.abilities),
                        keywordAbilities: card.keywordAbilities || [],
                    },
                });
                importedCount++;
                if (importedCount % 100 === 0) {
                    console.log(`⏳ Upserted ${importedCount} cards...`);
                }
            }
            catch (error) {
                console.error(`❌ Error importing card ${card.id}:`, error);
            }
        }
        console.log(`✅ Upserted ${importedCount} cards (inserted or updated)`);
        // Import French translations
        console.log('\n📥 Importing French translations...');
        await importTranslations('fr');
        // Import German translations
        console.log('\n📥 Importing German translations...');
        await importTranslations('de');
        // Import Italian translations
        console.log('\n📥 Importing Italian translations...');
        await importTranslations('it');
        console.log('\n🎉 Card import completed successfully!');
    }
    catch (error) {
        console.error('❌ Card import failed:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
async function importTranslations(language) {
    const cards = await fetchCards(language);
    console.log(`✅ Fetched ${cards.length} ${language.toUpperCase()} cards`);
    let importedCount = 0;
    for (const card of cards) {
        // Skip gateway cards
        if (card.setCode.toLowerCase().startsWith('gateway')) {
            continue;
        }
        try {
            // Find card by globalId (using findFirst since globalId is no longer unique)
            // Note: For LorcanaJSON imports, each card appears once per set, so findFirst is safe
            const dbCard = await prisma.card.findFirst({
                where: { globalId: card.id },
            });
            if (!dbCard) {
                console.warn(`⚠️  Card ${card.id} not found in database`);
                continue;
            }
            // Upsert translation (update if exists, create if not)
            await prisma.cardTranslation.upsert({
                where: {
                    cardId_language: {
                        cardId: dbCard.id,
                        language,
                    },
                },
                update: {
                    name: card.name,
                    version: card.version || null,
                    fullName: card.fullName,
                    text: card.fullText || '',
                    flavorText: card.flavorText || null,
                    imageUrl: card.images.full,
                    story: card.story || null,
                    abilities: extractAbilityTexts(card.abilities),
                    keywordAbilities: card.keywordAbilities || [],
                },
                create: {
                    cardId: dbCard.id,
                    language,
                    name: card.name,
                    version: card.version || null,
                    fullName: card.fullName,
                    text: card.fullText || '',
                    flavorText: card.flavorText || null,
                    imageUrl: card.images.full,
                    story: card.story || null,
                    abilities: extractAbilityTexts(card.abilities),
                    keywordAbilities: card.keywordAbilities || [],
                },
            });
            importedCount++;
            if (importedCount % 100 === 0) {
                console.log(`⏳ Upserted ${importedCount} ${language.toUpperCase()} translations...`);
            }
        }
        catch (error) {
            console.error(`❌ Error importing ${language} translation for card ${card.id}:`, error);
        }
    }
    console.log(`✅ Upserted ${importedCount} ${language.toUpperCase()} translations (inserted or updated)`);
}
// ============================================
// CLI Setup and Routing
// ============================================
const program = new commander_1.Command();
program
    .name('importCards')
    .description('Import Lorcana cards and sets from various data sources')
    .option('-s, --source <type>', 'Data source: lorcanajson | official | merged', 'merged')
    .parse(process.argv);
const options = program.opts();
const dataSource = options.source;
console.log(`🎯 Import source selected: ${dataSource}\n`);
// Route to appropriate import function
if (dataSource === 'lorcanajson') {
    console.log('📦 Using LorcanaJSON as data source...\n');
    importCards().then();
}
else if (dataSource === 'official') {
    console.log('📦 Using Official Ravensburger API as data source...\n');
    (0, importCardsOfficial_1.importFromOfficialAPI)().then();
}
else if (dataSource === 'merged') {
    console.log('📦 Using merged data from both LorcanaJSON and Official API...\n');
    (0, importCardsMerged_1.importMergedData)().then();
}
else {
    console.error(`❌ Invalid source: ${dataSource}`);
    console.error('Valid sources: lorcanajson, official, merged');
    process.exit(1);
}
//# sourceMappingURL=importCards.js.map
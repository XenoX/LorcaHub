import axios from 'axios';
import { PrismaClient, CardType, CardRarity } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import { Command } from 'commander';
import { importMergedData } from './importCardsMerged';
import { importFromOfficialAPI } from './importCardsOfficial';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
  ? '.env.staging'
  : '.env';

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

// Create a dedicated Prisma instance for import with minimal logging
const prisma = new PrismaClient({
  log: ['error'], // Only log errors, not queries
});

interface CardAbility {
  effect?: string;
  fullText?: string;
  name?: string;
  type?: string;
  keyword?: string;
  keywordValue?: string;
  keywordValueNumber?: number;
}

interface LorcanaCard {
  id: number;
  name: string;
  version?: string;
  fullName: string;
  cost: number;
  inkwell: boolean;
  color?: string | string[]; // Peut-être une couleur unique ou un tableau pour les cartes bicolores
  type: string;
  strength?: number;
  willpower?: number;
  lore?: number;
  moveCost?: number;
  rarity: string;
  fullText?: string;
  flavorText?: string;
  story?: string; // Nom de la licence (ex: "Cinderella", "Zootopia")
  abilities?: CardAbility[]; // Abilités de la carte (objets complexes)
  keywordAbilities?: string[]; // Mots-clés (Combattant, Rush, etc.)
  images: {
    full: string;
    foil?: string;
  };
  foilTypes?: string[]; // Array of foil types (e.g., ["Standard", "Foil"])
  allowedInFormats: {
    Core: { allowed: boolean };
    Infinity: { allowed: boolean };
  };
  subtypes?: string[];
  artists?: string[];
  setCode: string;
  number: string | number;
  variant?: string;
  promoGrouping?: string; // For SPECIAL rarity cards (e.g., "P1", "P2")
  externalLinks?: {
    cardmarketUrl?: string;
    cardTraderUrl?: string;
    tcgPlayerUrl?: string;
  };
}

interface LorcanaSet {
  number: number;
  name: string;
  type: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  hasAllCards: boolean;
  allowedInFormats: {
    Core: { allowed: boolean };
    Infinity: { allowed: boolean };
  };
}

interface LorcanaJsonResponse {
  sets: Record<string, LorcanaSet>;
  cards: LorcanaCard[];
}

const LORCANA_JSON_URLS = {
  en: 'https://lorcanajson.org/files/current/en/allCards.json',
  fr: 'https://lorcanajson.org/files/current/fr/allCards.json',
  de: 'https://lorcanajson.org/files/current/de/allCards.json',
  it: 'https://lorcanajson.org/files/current/it/allCards.json',
};

const cardTypeMap: Record<string, CardType> = {
  Character: 'CHARACTER',
  Action: 'ACTION',
  Item: 'ITEM',
  Location: 'LOCATION',
};

const cardRarityMap: Record<string, CardRarity> = {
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
function normalizeColors(color?: string | string[]): string[] {
  if (!color) return [];
  if (Array.isArray(color)) return color;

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
function getVariant(card: LorcanaCard): string {
  // If promoGrouping is present, use it (for SPECIAL, ENCHANTED, etc.)
  if (card.promoGrouping) {
    // Convert "P1" to "p1" for consistency
    return card.promoGrouping.toLowerCase();
  }

  return card.variant || '';
}

// Helper function to extract ability texts from ability objects
function extractAbilityTexts(abilities?: CardAbility[]): string[] {
  if (!abilities || !Array.isArray(abilities)) {
    return [];
  }

  return abilities
    .map(ability => ability.fullText || ability.effect || '')
    .filter(text => text.trim() !== '');
}

// Helper function to determine if a card exists in non-foil version
// LorcanaJSON: foilTypes includes "None" means non-foil exists
function deriveHasNonFoil(card: LorcanaCard): boolean {
  if (card.foilTypes && Array.isArray(card.foilTypes)) {
    return card.foilTypes.some(type => type.toLowerCase() === 'none');
  }
  return true; // Default to true if no data
}

// Helper function to determine if a card exists in foil version
// LorcanaJSON: foilTypes = ["None"] means no foil, ["None", "Silver"] means foil exists
function deriveHasFoil(card: LorcanaCard): boolean {
  if (card.foilTypes && Array.isArray(card.foilTypes)) {
    // If foilTypes has more than just "None", the card has foil versions
    return card.foilTypes.length > 1 ||
           (card.foilTypes.length === 1 && card.foilTypes[0].toLowerCase() !== 'none');
  }
  return false;
}

async function fetchData(language: string): Promise<LorcanaJsonResponse> {
  const url = LORCANA_JSON_URLS[language as keyof typeof LORCANA_JSON_URLS];

  if (!url) {
    throw new Error(`Unsupported language: ${language}`);
  }

  console.log(`📥 Fetching ${language.toUpperCase()} data from ${url}...`);

  const response = await axios.get<LorcanaJsonResponse>(url);
  return response.data;
}

async function fetchCards(language: string): Promise<LorcanaCard[]> {
  const data = await fetchData(language);
  return data.cards || [];
}

async function importSets() {
  console.log('📚 Importing sets...');

  // Import sets from all languages
  const languages = ['en', 'fr', 'de', 'it'];
  const setsData: Record<string, Record<string, LorcanaSet>> = {};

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
    } catch (error) {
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
            hasNonFoil: deriveHasNonFoil(card),
            hasFoil: deriveHasFoil(card),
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
            hasNonFoil: deriveHasNonFoil(card),
            hasFoil: deriveHasFoil(card),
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
      } catch (error) {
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
  } catch (error) {
    console.error('❌ Card import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function importTranslations(language: string) {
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
    } catch (error) {
      console.error(`❌ Error importing ${language} translation for card ${card.id}:`, error);
    }
  }

  console.log(`✅ Upserted ${importedCount} ${language.toUpperCase()} translations (inserted or updated)`);
}

// ============================================
// CLI Setup and Routing
// ============================================

const program = new Command();

program
  .name('importCards')
  .description('Import Lorcana cards and sets from various data sources')
  .option('-s, --source <type>', 'Data source: lorcanajson | official | merged', 'merged')
  .parse(process.argv);

const options = program.opts();
const dataSource = options.source as string;

console.log(`🎯 Import source selected: ${dataSource}\n`);

// Route to appropriate import function
if (dataSource === 'lorcanajson') {
  console.log('📦 Using LorcanaJSON as data source...\n');
  importCards().then();
} else if (dataSource === 'official') {
  console.log('📦 Using Official Ravensburger API as data source...\n');
  importFromOfficialAPI().then();
} else if (dataSource === 'merged') {
  console.log('📦 Using merged data from both LorcanaJSON and Official API...\n');
  importMergedData().then();
} else {
  console.error(`❌ Invalid source: ${dataSource}`);
  console.error('Valid sources: lorcanajson, official, merged');
  process.exit(1);
}

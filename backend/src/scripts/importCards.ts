import axios from 'axios';
import { PrismaClient, CardType, CardRarity } from '@prisma/client';

// Create a dedicated Prisma instance for import with minimal logging
const prisma = new PrismaClient({
  log: ['error'], // Only log errors, not queries
});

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
  images: {
    full: string;
    foil?: string;
  };
  allowedInFormats: {
    Core: { allowed: boolean };
    Infinity: { allowed: boolean };
  };
  subtypes?: string[];
  artists?: string[];
  setCode: string;
  number: string | number;
  variant?: string;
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
  let skippedCount = 0;

  for (const [setCode, setInfo] of Object.entries(enSets)) {
    try {
      // Check if set already exists
      const existing = await prisma.set.findUnique({
        where: { setCode },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      // Parse dates
      const releaseDate = setInfo.releaseDate ? new Date(setInfo.releaseDate) : null;
      const prereleaseDate = setInfo.prereleaseDate ? new Date(setInfo.prereleaseDate) : null;

      // Create set with all translations
      await prisma.set.create({
        data: {
          number: setInfo.number,
          setCode,
          type: setInfo.type,
          releaseDate,
          prereleaseDate,
          hasAllCards: setInfo.hasAllCards,
          coreAllowed: setInfo.allowedInFormats?.Core?.allowed ?? true,
          infinityAllowed: setInfo.allowedInFormats?.Infinity?.allowed ?? true,
          translations: {
            create: languages.map((lang) => {
              const langSetInfo = setsData[lang]?.[setCode];
              return {
                language: lang,
                name: langSetInfo?.name || setInfo.name,
              };
            }),
          },
        },
      });

      importedCount++;
    } catch (error) {
      console.error(`❌ Error importing set ${setCode}:`, error);
    }
  }

  console.log(`✅ Imported ${importedCount} new sets`);
  console.log(`⏭️  Skipped ${skippedCount} existing sets`);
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
    let skippedCount = 0;

    for (const card of enCards) {
      try {
        // Check if card already exists
        const existing = await prisma.card.findUnique({
          where: { globalId: card.id },
        });

        if (existing) {
          skippedCount++;
          continue;
        }

        // Create card with English translation
        await prisma.card.create({
          data: {
            globalId: card.id,
            setCode: card.setCode,
            number: typeof card.number === 'number' ? card.number : parseInt(card.number, 10),
            variant: card.variant || null,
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
            coreAllowed: card.allowedInFormats?.Core?.allowed ?? true,
            infinityAllowed: card.allowedInFormats?.Infinity?.allowed ?? true,
            subtypes: card.subtypes || [],
            artists: card.artists || [],
            translations: {
              create: {
                language: 'en',
                name: card.name,
                version: card.version || null,
                fullName: card.fullName,
                text: card.fullText || '',
                flavorText: card.flavorText || null,
                imageUrl: card.images.full,
              },
            },
          },
        });

        importedCount++;

        if (importedCount % 100 === 0) {
          console.log(`⏳ Imported ${importedCount} cards...`);
        }
      } catch (error) {
        console.error(`❌ Error importing card ${card.id}:`, error);
      }
    }

    console.log(`✅ Imported ${importedCount} new cards`);
    console.log(`⏭️  Skipped ${skippedCount} existing cards`);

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
  let skippedCount = 0;

  for (const card of cards) {
    try {
      // Find card by globalId
      const dbCard = await prisma.card.findUnique({
        where: { globalId: card.id },
        include: {
          translations: {
            where: { language },
          },
        },
      });

      if (!dbCard) {
        console.warn(`⚠️  Card ${card.id} not found in database`);
        continue;
      }

      // Check if translation already exists
      if (dbCard.translations.length > 0) {
        skippedCount++;
        continue;
      }

      // Create translation
      await prisma.cardTranslation.create({
        data: {
          cardId: dbCard.id,
          language,
          name: card.name,
          version: card.version || null,
          fullName: card.fullName,
          text: card.fullText || '',
          flavorText: card.flavorText || null,
          imageUrl: card.images.full,
        },
      });

      importedCount++;

      if (importedCount % 100 === 0) {
        console.log(`⏳ Imported ${importedCount} ${language.toUpperCase()} translations...`);
      }
    } catch (error) {
      console.error(`❌ Error importing ${language} translation for card ${card.id}:`, error);
    }
  }

  console.log(`✅ Imported ${importedCount} new ${language.toUpperCase()} translations`);
  console.log(`⏭️  Skipped ${skippedCount} existing translations`);
}

// Run import
importCards().then();

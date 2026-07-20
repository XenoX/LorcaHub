#!/usr/bin/env tsx

import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import {
  deriveCoreAllowed,
  deriveInfinityAllowed,
  normalizeColor,
  normalizeColors,
  deriveCardType,
  deriveCardRarity,
  normalizeSetCode,
  splitArtists,
  constructFullName,
  extractStory,
  normalizeSubtypes,
  sortColors,
  extractCardNumber,
  extractCardNumberAndVariant,
} from '../utils/cardDataNormalizers';
import { selectBestImage } from '../services/cards/ImageSelector';
import { deriveHasNonFoil, deriveHasFoil } from '../services/cards/CardDataMerger';
import {
  buildCoreLegalityContext,
  deriveCoreAllowedByDate,
  type CoreLegalityContext,
} from '../utils/coreRotation';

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

const OFFICIAL_API_BASE = 'https://api.lorcana.ravensburger.com/v3/catalog';
const LANGUAGES = ['en', 'fr', 'de', 'it'];

// ============================================
// TypeScript Interfaces for Official API
// ============================================

interface OfficialCardSet {
  id: string; // "set1", "set2", etc.
  sort_number: number;
  name: string;
  type: string; // "EXPANSION", "PROMO", etc.
  thumbnail_image_url?: string;
}

interface OfficialCardVariant {
  internal_id: string;
  variant_id: string; // e.g., "Standard" or "Foiled"
  regular_image_url?: string;
  detail_image_url?: string;
  is_foil: boolean;
}

interface OfficialCard {
  culture_invariant_id: number; // Unique card ID across all languages
  deck_building_id: string;
  name: string;
  subtitle?: string | null;
  title?: string; // Full name
  magic_ink_colors: string[]; // ["AMBER", "STEEL"]
  inkwell: boolean;
  ink_cost: number;
  rarity: string; // "Common", "Super Rare", etc.

  // Stats (null for non-character cards)
  strength?: number | null;
  willpower?: number | null;
  quest_value?: number | null; // Called "lore_value" in some APIs but "quest_value" here
  move_cost?: number | null;

  // Text
  rules_text?: string | null; // Rules text
  flavor_text?: string | null;

  // Metadata
  author?: string; // "Artist1 / Artist2"
  searchable_keywords?: string[]; // ["Jungle Book", "Beauty and the Beast"]
  subtypes?: string[]; // ["Hero", "Princess"]
  card_identifier?: string; // "1/204 EN 10" - human readable card reference

  // Set info
  card_sets: string[]; // ["set1", "set2"] - array of sets this card belongs to
  sort_number?: number;
  ink_convertible?: boolean; // Same as inkwell

  // Images
  thumbnail_url?: string;
  variants?: OfficialCardVariant[];

  // Format legality
  set_rotation_state?: string; // "CoreConstructed", "InfinityConstructed"
}

interface OfficialCatalogResponse {
  card_sets: OfficialCardSet[];
  cards: {
    characters?: OfficialCard[];
    actions?: OfficialCard[];
    items?: OfficialCard[];
    locations?: OfficialCard[];
    songs?: OfficialCard[];
  };
}

// ============================================
// Fetch Functions
// ============================================

async function fetchOfficialCatalog(language: string): Promise<OfficialCatalogResponse> {
  const url = `${OFFICIAL_API_BASE}/${language}`;
  console.log(`📥 Fetching ${language.toUpperCase()} data from ${url}...`);

  const response = await axios.get<OfficialCatalogResponse>(url);
  return response.data;
}

// ============================================
// Import Sets
// ============================================

async function importSets() {
  console.log('📚 Importing sets from Official API...');

  // Fetch sets from all languages
  const setsData: Record<string, OfficialCardSet[]> = {};
  for (const lang of LANGUAGES) {
    const catalog = await fetchOfficialCatalog(lang);
    setsData[lang] = catalog.card_sets;
  }

  // Use English as base
  const enSets = setsData['en'];
  let importedCount = 0;

  for (const setInfo of enSets) {
    try {
      const setCode = normalizeSetCode(setInfo.id);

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
        const langSet = setsData[lang].find(s => normalizeSetCode(s.id) === setCode);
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
    } catch (error) {
      console.error(`❌ Error importing set ${setInfo.id}:`, error);
    }
  }

  console.log(`✅ Upserted ${importedCount} sets from Official API`);
}

// ============================================
// Import Cards
// ============================================

async function importCardsFromCategory(
  category: string,
  cards: OfficialCard[],
  allLanguagesData: Record<string, OfficialCatalogResponse>,
  coreContext: CoreLegalityContext
) {
  console.log(`\n📦 Importing ${cards.length} ${category}...`);

  let importedCount = 0;

  for (const enCard of cards) {
    try {
      // Skip cards without any sets
      if (!enCard.card_sets || enCard.card_sets.length === 0) {
        console.warn(`⚠️  Card ${enCard.culture_invariant_id} has no sets, skipping...`);
        continue;
      }

      const cardType = deriveCardType(category);
      const rarity = deriveCardRarity(enCard.rarity);
      const colors = sortColors(normalizeColors(enCard.magic_ink_colors.map(normalizeColor)));
      const artists = splitArtists(enCard.author || '');

      // Get best image (official API only for now, no lorcanajson in this script)
      const imageSelection = await selectBestImage({
        lorcanaJsonImageUrl: null,
        officialDetailImageUrl: enCard.variants?.[0]?.detail_image_url || null,
        officialThumbnailUrl: enCard.thumbnail_url || null,
        // Note: uploadToB2 is false by default, images stay as source URLs
      });

      // Derive format legality from set_rotation_state
      const coreAllowed = deriveCoreAllowed(enCard.set_rotation_state);
      const infinityAllowed = deriveInfinityAllowed(enCard.set_rotation_state);

      // Determine if card has non-foil and foil versions (no LorcanaJSON data, so pass null)
      let hasNonFoil = deriveHasNonFoil(null, enCard);
      const hasFoil = deriveHasFoil(null, enCard);

      // Manual override: These C1 Challenge cards exist in both non-foil and foil versions
      // Source: CardMarket listings confirm both versions exist
      if (enCard.card_identifier) {
        const cardIdentifierLower = enCard.card_identifier.toLowerCase();
        const c1CardsWithNonFoil = ['3/c1', '4/c1', '8/c1', '9/c1', '10/c1'];
        if (c1CardsWithNonFoil.some(id => cardIdentifierLower.includes(id))) {
          hasNonFoil = true;
        }
      }

      // Extract card number and variant from card_identifier
      // Regular: "2/204 EN 1" → { number: 2, variant: null }
      // Promo: "8/C1 EN 1" → { number: 8, variant: "c1" }
      const cardInfo = extractCardNumberAndVariant(enCard.card_identifier);
      const cardNumber = cardInfo?.number ?? enCard.sort_number ?? 0;
      const cardVariant = cardInfo?.variant ?? null;

      // Loop through ALL sets this card belongs to
      // Deduplicate card_sets to avoid creating duplicates if API has duplicates
      const uniqueCardSets = [...new Set(enCard.card_sets)];

      for (const rawSetCode of uniqueCardSets) {
        const setCode = normalizeSetCode(rawSetCode);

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

        // CORE legality is date-authoritative for expansions (both enables and rotates out,
        // deferring premature source flags); promos/quests follow the source flag. This
        // script carries no individual ban data, so coreBannedSince is null here.
        const setCoreAllowed = deriveCoreAllowedByDate({
          sourceCoreAllowed: coreAllowed,
          setCode,
          coreBannedSince: null,
          context: coreContext,
        });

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
              hasNonFoil,
              hasFoil,
              cardMarketUrl: null, // Not provided by official API
              coreAllowed: setCoreAllowed,
              infinityAllowed,
              artists,
            },
          });
        } else {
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
              hasNonFoil,
              hasFoil,
              cardMarketUrl: null,
              coreAllowed: setCoreAllowed,
              infinityAllowed,
              artists,
            },
          });
        }

        // Import translations for all languages
        for (const lang of LANGUAGES) {
          const langCatalog = allLanguagesData[lang];
          const langCards = langCatalog.cards[category as keyof typeof langCatalog.cards] || [];
          const langCard = langCards.find(c => c.culture_invariant_id === enCard.culture_invariant_id);

          if (langCard) {
            const fullName = constructFullName(langCard.name, langCard.subtitle);
            const story = extractStory(langCard.searchable_keywords || []);

            // Get language-specific image
            const langImageSelection = await selectBestImage({
              lorcanaJsonImageUrl: null,
              officialDetailImageUrl: langCard.variants?.[0]?.detail_image_url || null,
              officialThumbnailUrl: langCard.thumbnail_url || null,
              // Note: uploadToB2 is false by default, images stay as source URLs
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
                subtypes: normalizeSubtypes(langCard.subtypes), // Translated subtypes for this language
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
                subtypes: normalizeSubtypes(langCard.subtypes), // Translated subtypes for this language
              },
            });
          }
        }

        importedCount++;

        if (importedCount % 50 === 0) {
          console.log(`⏳ Upserted ${importedCount} ${category} entries...`);
        }
      } // End of inner loop (for each set)
    } catch (error) {
      console.error(`❌ Error importing card ${enCard.culture_invariant_id}:`, error);
    }
  }

  console.log(`✅ Upserted ${importedCount} ${category} entries across all sets`);
}

async function importCards() {
  console.log('🃏 Importing cards from Official API...');

  // Fetch all languages
  const allLanguagesData: Record<string, OfficialCatalogResponse> = {};
  for (const lang of LANGUAGES) {
    allLanguagesData[lang] = await fetchOfficialCatalog(lang);
  }

  // Use English as base
  const enCatalog = allLanguagesData['en'];

  // Build the date-based CORE-legal window from existing Set rows (this script does not
  // import release dates itself; they come from the merged/LorcanaJSON import).
  const dbSets = await prisma.set.findMany({
    select: { setCode: true, type: true, releaseDate: true, prereleaseDate: true },
  });
  const coreContext = buildCoreLegalityContext(dbSets, new Date());
  console.log(
    `🛡️  CORE-legal sets (by release date): ${[...coreContext.coreLegalSetCodes].join(', ')}`
  );

  // Import cards by category
  const categories = ['characters', 'actions', 'items', 'locations'] as const;

  for (const category of categories) {
    const cards = enCatalog.cards[category] || [];
    if (cards.length > 0) {
      await importCardsFromCategory(category, cards, allLanguagesData, coreContext);
    }
  }

  console.log('\n🎉 Card import from Official API completed successfully!');
}

// ============================================
// Main Import Function
// ============================================

export async function importFromOfficialAPI() {
  try {
    console.log('🚀 Starting import from Official Ravensburger Lorcana API...\n');

    // Import sets first
    await importSets();

    // Import cards
    await importCards();

    console.log('\n✅ Import completed successfully!');
  } catch (error) {
    console.error('\n❌ Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run import if called directly
if (require.main === module) {
  importFromOfficialAPI();
}

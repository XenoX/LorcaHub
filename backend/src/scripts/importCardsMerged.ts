#!/usr/bin/env tsx

import { PrismaClient, CardType, CardRarity } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import {
  fetchLorcanaJson,
  fetchOfficialCatalog,
  mergeCardData,
  mergeSetData,
  findLorcanaCardById,
} from '../services/cards/CardDataMerger';
import { normalizeSetCode, mapOfficialToLorcanaSetCode } from '../utils/cardDataNormalizers';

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

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

// ============================================
// Import Sets with Merged Data
// ============================================

async function importMergedSets(
  allLanguagesOfficial: any,
  allLanguagesLorcana: any
) {
  console.log('📚 Importing sets with merged data...');

  const enOfficialSets = allLanguagesOfficial['en'].card_sets;
  const enLorcanaSets = allLanguagesLorcana['en'].sets;

  let importedCount = 0;

  for (const officialSet of enOfficialSets) {
    try {
      const setCode = normalizeSetCode(officialSet.id);

      // Skip gateway sets
      if (setCode.toLowerCase().startsWith('gateway')) {
        console.log(`⏭️  Skipping gateway set: ${setCode}`);
        continue;
      }

      // Map official setCode to LorcanaJSON format (quest1 → Q1)
      const lorcanaSetCode = mapOfficialToLorcanaSetCode(setCode);
      const lorcanaSet = enLorcanaSets[lorcanaSetCode] || null;

      // Merge set data
      const mergedSet = mergeSetData(officialSet, lorcanaSet);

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
        const langOfficialSet = allLanguagesOfficial[lang].card_sets.find(
          (s: any) => normalizeSetCode(s.id) === setCode
        );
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
    } catch (error) {
      console.error(`❌ Error importing set ${officialSet.id}:`, error);
    }
  }

  console.log(`✅ Upserted ${importedCount} sets with merged data`);
}

// ============================================
// Import Cards with Merged Data
// ============================================

async function importMergedCardsFromCategory(
  category: string,
  officialCards: any[],
  lorcanaCards: any[],
  allLanguagesOfficial: any,
  allLanguagesLorcana: any
) {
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
      const lorcanaCard = findLorcanaCardById(lorcanaCards, officialCard.culture_invariant_id);

      if (lorcanaCard) {
        enrichedCount++;
      }

      // Loop through ALL sets this card belongs to
      // Deduplicate card_sets to avoid creating duplicates if API has duplicates
      const uniqueCardSets = [...new Set(officialCard.card_sets)];

      for (const rawSetCode of uniqueCardSets) {
        const setCode = normalizeSetCode(rawSetCode as string);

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
        const officialSet = allLanguagesOfficial['en'].card_sets.find(
          (s: any) => normalizeSetCode(s.id) === setCode
        );
        // Map official setCode to LorcanaJSON format (quest1 → Q1)
        const lorcanaSetCode = mapOfficialToLorcanaSetCode(setCode);
        const lorcanaSet = allLanguagesLorcana['en'].sets?.[lorcanaSetCode] || null;

        if (!officialSet) {
          console.warn(`⚠️  Set ${setCode} not found in official API`);
          continue;
        }

        // Merge card data from both sources
        const mergedCard = mergeCardData(
          officialCard,
          lorcanaCard,
          category,
          officialSet,
          lorcanaSet,
          allLanguagesOfficial,
          allLanguagesLorcana
        );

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
              type: mergedCard.type as CardType,
              cost: mergedCard.cost,
              inkwell: mergedCard.inkwell,
              colors: mergedCard.colors,
              strength: mergedCard.strength,
              willpower: mergedCard.willpower,
              lore: mergedCard.lore,
              moveCost: mergedCard.moveCost,
              rarity: mergedCard.rarity as CardRarity,
              imageUrl: mergedCard.imageUrl,
              imageFoilUrl: mergedCard.imageFoilUrl,
              hasNonFoil: mergedCard.hasNonFoil,
              hasFoil: mergedCard.hasFoil,
              cardMarketUrl: mergedCard.cardMarketUrl,
              coreAllowed: mergedCard.coreAllowed,
              infinityAllowed: mergedCard.infinityAllowed,
              artists: mergedCard.artists,
            },
          });
        } else {
          // Create new card
          upsertedCard = await prisma.card.create({
            data: {
              globalId: mergedCard.globalId,
              setCode: mergedCard.setCode,
              number: mergedCard.number,
              variant: mergedCard.variant,
              type: mergedCard.type as CardType,
              cost: mergedCard.cost,
              inkwell: mergedCard.inkwell,
              colors: mergedCard.colors,
              strength: mergedCard.strength,
              willpower: mergedCard.willpower,
              lore: mergedCard.lore,
              moveCost: mergedCard.moveCost,
              rarity: mergedCard.rarity as CardRarity,
              imageUrl: mergedCard.imageUrl,
              imageFoilUrl: mergedCard.imageFoilUrl,
              hasNonFoil: mergedCard.hasNonFoil,
              hasFoil: mergedCard.hasFoil,
              cardMarketUrl: mergedCard.cardMarketUrl,
              coreAllowed: mergedCard.coreAllowed,
              infinityAllowed: mergedCard.infinityAllowed,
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
              subtypes: translation.subtypes,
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
              subtypes: translation.subtypes,
            },
          });
        }
      }

        importedCount++;

        if (importedCount % 50 === 0) {
          console.log(`⏳ Upserted ${importedCount} ${category} entries (${enrichedCount} unique cards enriched with LorcanaJSON)...`);
        }
      } // End of inner loop (for each set)
    } catch (error) {
      console.error(`❌ Error importing card ${officialCard.culture_invariant_id}:`, error);
    }
  }

  console.log(`✅ Upserted ${importedCount} ${category} entries across all sets (${enrichedCount} unique cards enriched with LorcanaJSON data)`);
}

// ============================================
// Main Import Function
// ============================================

export async function importMergedData() {
  try {
    console.log('🚀 Starting merged import from Official API + LorcanaJSON...\n');

    // Fetch all data from both sources
    console.log('📥 Fetching data from all sources...');
    const allLanguagesOfficial: Record<string, any> = {};
    const allLanguagesLorcana: Record<string, any> = {};

    for (const lang of LANGUAGES) {
      console.log(`  - Fetching ${lang.toUpperCase()} from Official API...`);
      allLanguagesOfficial[lang] = await fetchOfficialCatalog(lang);

      console.log(`  - Fetching ${lang.toUpperCase()} from LorcanaJSON...`);
      allLanguagesLorcana[lang] = await fetchLorcanaJson(lang);
    }

    console.log('✅ All data fetched successfully\n');

    // Import sets with merged data
    await importMergedSets(allLanguagesOfficial, allLanguagesLorcana);

    // Import cards by category (using Official API as base)
    const enOfficialCatalog = allLanguagesOfficial['en'];
    const enLorcanaCards = allLanguagesLorcana['en'].cards;

    const categories = ['characters', 'actions', 'items', 'locations'] as const;

    let totalCards = 0;
    for (const category of categories) {
      const officialCards = enOfficialCatalog.cards[category] || [];
      if (officialCards.length > 0) {
        await importMergedCardsFromCategory(
          category,
          officialCards,
          enLorcanaCards,
          allLanguagesOfficial,
          allLanguagesLorcana
        );
        totalCards += officialCards.length;
      }
    }

    console.log(`\n🎉 Merged import completed successfully!`);
    console.log(`📊 Total cards processed: ${totalCards}`);
    console.log(`💡 Cards enriched with LorcanaJSON data where available`);
    console.log(`🖼️  Image priority: LorcanaJSON > Official detail > Thumbnail`);
  } catch (error) {
    console.error('\n❌ Merged import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run import if called directly
if (require.main === module) {
  importMergedData();
}

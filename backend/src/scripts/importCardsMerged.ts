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
import { normalizeSetCode, mapOfficialToLorcanaSetCode, normalizeCardName } from '../utils/cardDataNormalizers';
import {
  buildCoreLegalityContext,
  deriveCoreAllowedByDate,
  type CoreLegalityContext,
  type SetForRotation,
} from '../utils/coreRotation';
import { CardCacheService } from '../services/cards/CardCacheService';
import { connectRedis, redisClient } from '../config/redis';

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
// Command Line Arguments
// ============================================

interface ImportOptions {
  setFilter: string | null;  // Filter by set code (e.g., "11")
  uploadToB2: boolean;       // Whether to upload images to B2
}

function parseArgs(): ImportOptions {
  const args = process.argv.slice(2);
  const options: ImportOptions = {
    setFilter: null,
    uploadToB2: true,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--set' && args[i + 1]) {
      options.setFilter = args[i + 1];
      i++;
    } else if (args[i] === '--no-upload') {
      options.uploadToB2 = false;
    }
  }

  return options;
}

// ============================================
// Helper: Extract keyword abilities from API
// ============================================

/**
 * Extracts keyword abilities from official API search_filters for each language
 * @param allLanguagesOfficial - Official API data for all languages
 * @returns Record of language -> array of ability names
 */
function extractKeywordAbilitiesByLang(allLanguagesOfficial: Record<string, any>): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const lang of LANGUAGES) {
    const searchFilters = allLanguagesOfficial[lang]?.search_filters;
    if (!searchFilters) {
      result[lang] = [];
      continue;
    }

    const abilities = [
      ...(searchFilters.character_abilities || []),
      ...(searchFilters.action_abilities || []),
      ...(searchFilters.item_abilities || []),
      ...(searchFilters.location_abilities || []),
    ].map((term: any) => term.term_in_search_filter);

    // Deduplicate and filter empty
    result[lang] = [...new Set(abilities)].filter((a: string) => a && a.trim() !== '');
  }

  return result;
}

// ============================================
// Import Sets with Merged Data
// ============================================

/**
 * Builds the date-based CORE-legal set codes from the source catalogs.
 * Set type comes from the Official API, release dates from LorcanaJSON (same mapping as
 * mergeSetData). Used to defer premature CORE rotations during import.
 */
function buildCoreLegalityContextFromSources(
  allLanguagesOfficial: any,
  allLanguagesLorcana: any,
  now: Date
): CoreLegalityContext {
  const enOfficialSets = allLanguagesOfficial['en'].card_sets;
  const enLorcanaSets = allLanguagesLorcana['en'].sets;

  const sets: SetForRotation[] = enOfficialSets.map((officialSet: any) => {
    const setCode = normalizeSetCode(officialSet.id);
    const lorcanaSet = enLorcanaSets[mapOfficialToLorcanaSetCode(setCode)] || null;
    return {
      setCode,
      type: officialSet.type.toLowerCase(),
      releaseDate: lorcanaSet?.releaseDate ? new Date(lorcanaSet.releaseDate) : null,
      prereleaseDate: lorcanaSet?.prereleaseDate ? new Date(lorcanaSet.prereleaseDate) : null,
    };
  });

  return buildCoreLegalityContext(sets, now);
}

async function importMergedSets(
  allLanguagesOfficial: any,
  allLanguagesLorcana: any,
  coreContext: CoreLegalityContext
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

      // Defer premature CORE rotation: keep the set CORE-legal until its rotation
      // actually takes effect (date-based window), regardless of the source flag.
      const setCoreAllowed = deriveCoreAllowedByDate({
        sourceCoreAllowed: mergedSet.coreAllowed,
        setCode: mergedSet.setCode,
        coreBannedSince: null,
        context: coreContext,
      });

      // Upsert set
      const upsertedSet = await prisma.set.upsert({
        where: { setCode: mergedSet.setCode },
        update: {
          number: mergedSet.number,
          type: mergedSet.type,
          releaseDate: mergedSet.releaseDate,
          prereleaseDate: mergedSet.prereleaseDate,
          hasAllCards: mergedSet.hasAllCards,
          coreAllowed: setCoreAllowed,
          infinityAllowed: mergedSet.infinityAllowed,
        },
        create: {
          number: mergedSet.number,
          setCode: mergedSet.setCode,
          type: mergedSet.type,
          releaseDate: mergedSet.releaseDate,
          prereleaseDate: mergedSet.prereleaseDate,
          hasAllCards: mergedSet.hasAllCards,
          coreAllowed: setCoreAllowed,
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
  allLanguagesLorcana: any,
  coreContext: CoreLegalityContext,
  keywordAbilitiesByLang: Record<string, string[]> = {},
  options: ImportOptions = { setFilter: null, uploadToB2: true }
): Promise<{ importedCount: number; modifiedCount: number }> {
  console.log(`\n📦 Importing ${officialCards.length} ${category} with merged data...`);

  let importedCount = 0;
  let createdCount = 0; // New cards created
  let modifiedCount = 0; // Cards created or updated with changes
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

        // Filter by set if specified
        if (options.setFilter && setCode !== options.setFilter) {
          continue;
        }

        // Skip Quest reprints (non-SPECIAL cards from Quest sets)
        // Check if it's a Quest set and if the card is not SPECIAL rarity
        if (setCode.toLowerCase().startsWith('q')) {
          // Get the rarity from lorcanaCard if available, otherwise from officialCard
          const cardRarity = lorcanaCard?.rarity || category;
          // Skip non-SPECIAL Quest cards
          if (cardRarity !== 'Special' && cardRarity !== 'SPECIAL') {
            continue;
          }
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
        const mergedCard = await mergeCardData(
          officialCard,
          lorcanaCard,
          category,
          officialSet,
          lorcanaSet,
          allLanguagesOfficial,
          allLanguagesLorcana,
          options.uploadToB2,
          keywordAbilitiesByLang
        );

        // Override setCode with the current set in the loop
        mergedCard.setCode = setCode;

        // CORE legality is date-authoritative for expansions (the release-date window both
        // enables and rotates out, deferring premature source flags); promos/quests follow
        // the source flag, and individual bans (coreBannedSince) always win.
        mergedCard.coreAllowed = deriveCoreAllowedByDate({
          sourceCoreAllowed: mergedCard.coreAllowed,
          setCode,
          coreBannedSince: mergedCard.coreBannedSince,
          context: coreContext,
        });

        // Skip Quest SPECIAL cards that already exist in a regular (non-Quest) set
        // e.g. card 34/P2 exists in both chapter 8 and Q2, keep the chapter 8 version
        if (setCode.toLowerCase().startsWith('q') && mergedCard.variant) {
          const existsInRegularSet = await prisma.card.findFirst({
            where: {
              number: mergedCard.number,
              variant: mergedCard.variant,
              NOT: { setCode: { startsWith: 'Q' } },
            },
          });
          if (existsInRegularSet) {
            console.log(`⏭️  Skipping Quest card ${mergedCard.number}/${mergedCard.variant} (already exists in set ${existsInRegularSet.setCode})`);
            continue;
          }
        }

        // Check if card exists (by setCode, number, variant)
        const existingCard = await prisma.card.findFirst({
          where: {
            setCode: mergedCard.setCode,
            number: mergedCard.number,
            variant: mergedCard.variant,
          },
        });

        let upsertedCard;
        let wasModified = false;
        if (existingCard) {
          // Skip custom cards (created manually by admin/moderator)
          if (existingCard.isCustom) {
            console.log(`⏭️  Skipping custom card ${existingCard.id} (${mergedCard.setCode}/${mergedCard.number})`);
            importedCount++;
            continue;
          }
          // Check if any field changed
          const hasChanges =
            existingCard.globalId !== mergedCard.globalId ||
            existingCard.type !== mergedCard.type ||
            existingCard.cost !== mergedCard.cost ||
            existingCard.inkwell !== mergedCard.inkwell ||
            JSON.stringify(existingCard.colors) !== JSON.stringify(mergedCard.colors) ||
            existingCard.strength !== mergedCard.strength ||
            existingCard.willpower !== mergedCard.willpower ||
            existingCard.lore !== mergedCard.lore ||
            existingCard.moveCost !== mergedCard.moveCost ||
            existingCard.rarity !== mergedCard.rarity ||
            existingCard.imageUrl !== mergedCard.imageUrl ||
            existingCard.imageFoilUrl !== mergedCard.imageFoilUrl ||
            existingCard.hasNonFoil !== mergedCard.hasNonFoil ||
            existingCard.hasFoil !== mergedCard.hasFoil ||
            (!existingCard.cardMarketUrl && mergedCard.cardMarketUrl !== existingCard.cardMarketUrl) ||
            existingCard.coreAllowed !== mergedCard.coreAllowed ||
            existingCard.coreBannedSince?.getTime() !== mergedCard.coreBannedSince?.getTime() ||
            existingCard.infinityAllowed !== mergedCard.infinityAllowed ||
            existingCard.infinityBannedSince?.getTime() !== mergedCard.infinityBannedSince?.getTime() ||
            JSON.stringify(existingCard.artists) !== JSON.stringify(mergedCard.artists);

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
              cardMarketUrl: existingCard.cardMarketUrl || mergedCard.cardMarketUrl,
              coreAllowed: mergedCard.coreAllowed,
              coreBannedSince: mergedCard.coreBannedSince,
              infinityAllowed: mergedCard.infinityAllowed,
              infinityBannedSince: mergedCard.infinityBannedSince,
              artists: mergedCard.artists,
            },
          });

          if (hasChanges) {
            wasModified = true;
          }
        } else {
          // Create new card
          wasModified = true;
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
              coreBannedSince: mergedCard.coreBannedSince,
              infinityAllowed: mergedCard.infinityAllowed,
              infinityBannedSince: mergedCard.infinityBannedSince,
              artists: mergedCard.artists,
            },
          });
          createdCount++;
        }

        if (wasModified) {
          modifiedCount++;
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
              name: normalizeCardName(translation.name),
              version: translation.version,
              fullName: normalizeCardName(translation.fullName),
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
              name: normalizeCardName(translation.name),
              version: translation.version,
              fullName: normalizeCardName(translation.fullName),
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

  console.log(`✅ Upserted ${importedCount} ${category} entries (${createdCount} new, ${modifiedCount - createdCount} updated, ${enrichedCount} enriched with LorcanaJSON)`);
  return { importedCount, modifiedCount };
}

// ============================================
// Import Quest SPECIAL Cards (not in Official API)
// ============================================

async function importQuestSpecialCards(allLanguagesLorcana: any): Promise<number> {
  let importedCount = 0;

  // Get all Quest cards from LorcanaJSON (Q1, Q2, etc.)
  const enQuestCards = allLanguagesLorcana['en'].cards.filter((card: any) =>
    card.setCode?.toUpperCase().startsWith('Q') && card.rarity === 'Special'
  );

  console.log(`Found ${enQuestCards.length} Quest SPECIAL cards in LorcanaJSON`);

  for (const card of enQuestCards) {
    try {
      const cardNumber = typeof card.number === 'number' ? card.number : parseInt(card.number, 10);
      const cardVariant = card.promoGrouping?.toLowerCase() || card.variant || '';

      // Check if card already exists in this Quest set
      const existingCard = await prisma.card.findFirst({
        where: {
          setCode: card.setCode,
          number: cardNumber,
          variant: cardVariant,
        },
      });

      if (existingCard) {
        // Card already exists, skip
        continue;
      }

      // Skip Quest SPECIAL cards that already exist in a regular (non-Quest) set
      if (cardVariant) {
        const existsInRegularSet = await prisma.card.findFirst({
          where: {
            number: cardNumber,
            variant: cardVariant,
            NOT: { setCode: { startsWith: 'Q' } },
          },
        });
        if (existsInRegularSet) {
          console.log(`⏭️  Skipping Quest card ${cardNumber}/${cardVariant} (already exists in set ${existsInRegularSet.setCode})`);
          continue;
        }
      }

      // Create new Quest SPECIAL card
      const upsertedCard = await prisma.card.create({
        data: {
          globalId: card.id,
          setCode: card.setCode,
          number: cardNumber,
          variant: cardVariant,
          type: card.type === 'Character' ? 'CHARACTER' : card.type === 'Action' ? 'ACTION' : card.type === 'Item' ? 'ITEM' : 'LOCATION',
          cost: card.cost,
          inkwell: card.inkwell,
          colors: Array.isArray(card.color) ? card.color : card.color ? card.color.split('-') : [],
          strength: card.strength || null,
          willpower: card.willpower || null,
          lore: card.lore || null,
          moveCost: card.moveCost || null,
          rarity: 'SPECIAL',
          imageUrl: card.images.full,
          imageFoilUrl: card.images.foil || null,
          hasNonFoil: card.foilTypes?.includes('None') || true,
          hasFoil: card.foilTypes ? card.foilTypes.length > 1 : false,
          cardMarketUrl: card.externalLinks?.cardmarketUrl || null,
          coreAllowed: card.allowedInFormats?.Core?.allowed ?? false,
          infinityAllowed: card.allowedInFormats?.Infinity?.allowed ?? true,
          artists: card.artists || [],
        },
      });

      // Add translations for all languages
      for (const lang of LANGUAGES) {
        const langCard = allLanguagesLorcana[lang].cards.find((c: any) => c.id === card.id);
        if (langCard) {
          await prisma.cardTranslation.create({
            data: {
              cardId: upsertedCard.id,
              language: lang,
              name: langCard.name,
              version: langCard.version || null,
              fullName: langCard.fullName,
              text: langCard.fullText || '',
              flavorText: langCard.flavorText || null,
              imageUrl: langCard.images.full,
              story: langCard.story || null,
              abilities: langCard.abilities?.map((a: any) => a.fullText || a.effect || '').filter((t: string) => t.trim()) || [],
              keywordAbilities: langCard.keywordAbilities || [],
            },
          });
        }
      }

      importedCount++;
    } catch (error) {
      console.error(`❌ Error importing Quest SPECIAL card ${card.id}:`, error);
    }
  }

  console.log(`✅ Imported ${importedCount} Quest SPECIAL cards`);
  return importedCount;
}

// ============================================
// Main Import Function
// ============================================

export async function importMergedData() {
  const options = parseArgs();

  try {
    console.log('🚀 Starting merged import from Official API + LorcanaJSON...\n');

    // Show options
    if (options.setFilter) {
      console.log(`📋 Filtering by set: ${options.setFilter}`);
    }
    if (!options.uploadToB2) {
      console.log('📋 Image upload to B2: disabled');
    }
    console.log('');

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

    // Extract keyword abilities from Official API for all languages
    const keywordAbilitiesByLang = extractKeywordAbilitiesByLang(allLanguagesOfficial);
    console.log('🔑 Extracted keyword abilities for ability parsing:');
    for (const lang of LANGUAGES) {
      console.log(`   ${lang.toUpperCase()}: ${keywordAbilitiesByLang[lang]?.length || 0} abilities`);
    }
    console.log('');

    // Compute the date-authoritative CORE-legal window + expansion set once.
    const coreContext = buildCoreLegalityContextFromSources(
      allLanguagesOfficial,
      allLanguagesLorcana,
      new Date()
    );
    console.log(
      `🛡️  CORE-legal sets (by release date): ${[...coreContext.coreLegalSetCodes].join(', ')}\n`
    );

    // Import sets with merged data (skip if filtering by specific set)
    if (!options.setFilter) {
      await importMergedSets(allLanguagesOfficial, allLanguagesLorcana, coreContext);
    } else {
      console.log('⏭️  Skipping set import (filtering by specific set)');
    }

    // Import cards by category (using Official API as base)
    const enOfficialCatalog = allLanguagesOfficial['en'];
    const enLorcanaCards = allLanguagesLorcana['en'].cards;

    const categories = ['characters', 'actions', 'items', 'locations'] as const;

    let totalCards = 0;
    let totalModified = 0;
    for (const category of categories) {
      const officialCards = enOfficialCatalog.cards[category] || [];
      if (officialCards.length > 0) {
        const result = await importMergedCardsFromCategory(
          category,
          officialCards,
          enLorcanaCards,
          allLanguagesOfficial,
          allLanguagesLorcana,
          coreContext,
          keywordAbilitiesByLang,
          options
        );
        totalCards += officialCards.length;
        totalModified += result.modifiedCount;
      }
    }

    // Import Quest SPECIAL cards (not in Official API) - skip if filtering by specific set
    if (!options.setFilter || options.setFilter.toLowerCase().startsWith('q')) {
      console.log('\n📦 Importing Quest SPECIAL cards from LorcanaJSON...');
      const questCreated = await importQuestSpecialCards(allLanguagesLorcana);
      totalModified += questCreated;
    } else {
      console.log('\n⏭️  Skipping Quest SPECIAL cards (filtering by non-Quest set)');
    }

    console.log(`\n🎉 Merged import completed successfully!`);
    console.log(`📊 Total cards processed: ${totalCards}`);
    console.log(`📊 Cards modified: ${totalModified}`);
    console.log(`💡 Cards enriched with LorcanaJSON data where available`);
    console.log(`🖼️  Image priority: LorcanaJSON > Official detail > Thumbnail`);

    // Reload Redis card cache only if cards were created or modified
    if (totalModified > 0) {
      // Release this script's Prisma connections before the cache reload.
      // The downstream cache services use the singleton Prisma client from
      // config/database, which needs free PG slots to run findMany().
      // Without this, the 4 PM2 instances + this script's own pool can hit
      // PG max_connections and cause loadAllCardsToCache() to fail.
      await prisma.$disconnect();

      console.log('\n🔄 Reloading Redis card cache...');
      await connectRedis();
      const cacheResult = await CardCacheService.reloadCache();
      if (cacheResult.success) {
        console.log(`✅ Card cache reloaded successfully (${cacheResult.stats.cardCount} cards)`);
      } else {
        console.warn('⚠️  Card cache reload failed, cards will be cached on demand');
      }

      // Invalidate special cards cache (it depends on card data)
      const { CollectionService } = await import('../services/collection/CollectionService');
      await CollectionService.invalidateSpecialCardsCache();

      // Invalidate alter targets cache
      console.log('🔄 Invalidating alter targets cache...');
      const { CardService } = await import('../services/cards/CardService');
      const alterCacheResult = await CardService.invalidateAlterTargetsCache();
      console.log(`✅ Alter targets cache invalidated (${alterCacheResult.keysDeleted} keys deleted)`);

      // Invalidate and warm up popular cards cache
      console.log('🔄 Warming up popular cards cache...');
      const { PopularCardsService } = await import('../services/cards/PopularCardsService');
      await PopularCardsService.invalidateCache();
      const warmupResult = await PopularCardsService.warmupCache();
      if (warmupResult.success) {
        console.log(`✅ Popular cards cache warmed up (${warmupResult.keyCount} keys)`);
      } else {
        console.warn('⚠️  Popular cards cache warmup failed');
      }
    } else {
      console.log('\n⏭️  No cards modified, skipping cache reload');
    }
  } catch (error) {
    console.error('\n❌ Merged import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    if (redisClient.isOpen) {
      await redisClient.quit();
    }
  }
}

// Run import if called directly
if (require.main === module) {
  importMergedData();
}

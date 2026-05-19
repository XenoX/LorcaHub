#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
  ? '.env.staging'
  : '.env';

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const prisma = new PrismaClient({
  log: ['error'],
});

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
type Language = typeof LANGUAGES[number];

/**
 * Create slug from English name
 */
function createSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Load a per-language map of cardId -> string[] for the requested CardTranslation field
 * (either "subtypes" or "keywordAbilities"). Only includes cards that have at least one entry.
 */
async function loadCardArrayByLang(
  field: 'subtypes' | 'keywordAbilities'
): Promise<Record<Language, Map<string, string[]>>> {
  const result = {} as Record<Language, Map<string, string[]>>;
  for (const lang of LANGUAGES) {
    const rows = await prisma.cardTranslation.findMany({
      where: { language: lang },
      select: { cardId: true, [field]: true } as { cardId: true; subtypes?: true; keywordAbilities?: true },
    });
    const map = new Map<string, string[]>();
    for (const row of rows) {
      const values = (row as { subtypes?: string[]; keywordAbilities?: string[] })[field];
      if (Array.isArray(values) && values.length > 0) {
        map.set(row.cardId, values);
      }
    }
    result[lang] = map;
  }
  return result;
}

/**
 * Import subtypes by deriving translations from CardTranslation.subtypes.
 *
 * Strategy: subtype arrays for a single card are kept in the same order across languages
 * by the cards import (it preserves the order the official API returns per-card). So for
 * each EN subtype we find any card that carries it, note its index in that card's EN array,
 * and read the same index in the FR/DE/IT arrays of the same card. This avoids the broken
 * "positional matching across the global search_filters list" approach that used to be here.
 */
async function importSubtypes() {
  console.log('\n📦 Importing subtypes from CardTranslation...');

  const cardSubtypes = await loadCardArrayByLang('subtypes');

  // Unique EN subtypes that actually appear on cards
  const enSubtypeSet = new Set<string>();
  for (const subtypes of cardSubtypes.en.values()) {
    for (const s of subtypes) enSubtypeSet.add(s);
  }
  console.log(`Found ${enSubtypeSet.size} unique subtypes in EN CardTranslation`);

  let importedCount = 0;
  let skippedCount = 0;
  const nonEnLangs = LANGUAGES.filter(l => l !== 'en');

  for (const enSubtype of enSubtypeSet) {
    try {
      const keyEn = createSlug(enSubtype);

      const existing = await prisma.subtype.findUnique({ where: { keyEn } });
      if (existing) {
        skippedCount++;
        continue;
      }

      const translations: Record<string, string> = { en: enSubtype };
      const missingLangs = new Set<Language>(nonEnLangs);

      for (const [cardId, enArr] of cardSubtypes.en) {
        if (missingLangs.size === 0) break;
        const position = enArr.indexOf(enSubtype);
        if (position < 0) continue;

        for (const lang of [...missingLangs]) {
          const langArr = cardSubtypes[lang].get(cardId);
          if (langArr && position < langArr.length) {
            translations[lang] = langArr[position];
            missingLangs.delete(lang);
          }
        }
      }

      for (const lang of missingLangs) {
        translations[lang] = enSubtype;
        console.warn(`⚠️  No ${lang.toUpperCase()} translation found for subtype "${enSubtype}", using English`);
      }

      await prisma.subtype.create({
        data: {
          keyEn,
          translations: {
            create: Object.entries(translations).map(([language, name]) => ({ language, name })),
          },
        },
      });

      importedCount++;
      if (importedCount % 10 === 0) {
        console.log(`⏳ Imported ${importedCount} subtypes...`);
      }
    } catch (error) {
      console.error(`❌ Error importing subtype "${enSubtype}":`, error);
    }
  }

  console.log(`✅ Imported ${importedCount} subtypes (skipped ${skippedCount} existing)`);
}

/**
 * Import keyword abilities by deriving translations from CardTranslation.keywordAbilities.
 *
 * The order of keywords within a card's keywordAbilities array is NOT reliable across
 * languages (the parser sorts by length descending and word names differ in length per
 * language), so we cannot use intra-card positional matching like we do for subtypes.
 *
 * Strategy:
 *  - Process EN abilities by descending card frequency (common abilities first).
 *  - For each EN ability, look for a card where EN has only this ability AND the lang
 *    has only one keyword — that's an unambiguous 1-to-1 mapping.
 *  - If no such card exists (rare abilities that always appear paired), pick the most
 *    frequent lang keyword that co-occurs with this EN ability, excluding lang keywords
 *    that have already been assigned as translations of previously-processed EN abilities.
 *    Sorting by frequency first ensures common pairs are locked in early, so by the time
 *    we get to a rare paired ability like "Puppy Shift" we can subtract its partner
 *    ("Bodyguard" → "Rempart") and only the correct translation remains.
 */
async function importAbilities() {
  console.log('\n📦 Importing abilities from CardTranslation...');

  const cardAbilities = await loadCardArrayByLang('keywordAbilities');

  // Count frequency of each EN keyword across cards
  const enFreq = new Map<string, number>();
  for (const kws of cardAbilities.en.values()) {
    for (const k of kws) enFreq.set(k, (enFreq.get(k) ?? 0) + 1);
  }
  const enAbilitiesSorted = [...enFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
  console.log(`Found ${enAbilitiesSorted.length} unique abilities in EN CardTranslation`);

  // Track translations already assigned per language so later (paired) abilities
  // don't reuse them. e.g. once Bodyguard → Rempart is known, Puppy Shift won't pick Rempart.
  const assignedByLang: Record<Language, Set<string>> = {
    en: new Set(),
    fr: new Set(),
    de: new Set(),
    it: new Set(),
  };

  let importedCount = 0;
  let skippedCount = 0;
  const nonEnLangs = LANGUAGES.filter(l => l !== 'en');

  for (const enAbility of enAbilitiesSorted) {
    try {
      const keyEn = createSlug(enAbility);

      const existing = await prisma.ability.findUnique({ where: { keyEn } });
      if (existing) {
        skippedCount++;
        continue;
      }

      const translations: Record<string, string> = { en: enAbility };

      for (const lang of nonEnLangs) {
        let translation: string | undefined;

        // First try unambiguous 1-to-1: card with only this EN ability and only one lang keyword.
        for (const [cardId, enKws] of cardAbilities.en) {
          if (enKws.length === 1 && enKws[0] === enAbility) {
            const langKws = cardAbilities[lang].get(cardId);
            if (langKws && langKws.length === 1) {
              translation = langKws[0];
              break;
            }
          }
        }

        // Fallback: top co-occurrence among unassigned lang keywords.
        if (!translation) {
          const counts = new Map<string, number>();
          for (const [cardId, enKws] of cardAbilities.en) {
            if (!enKws.includes(enAbility)) continue;
            const langKws = cardAbilities[lang].get(cardId);
            if (!langKws) continue;
            for (const lk of langKws) {
              if (assignedByLang[lang].has(lk)) continue;
              counts.set(lk, (counts.get(lk) ?? 0) + 1);
            }
          }
          if (counts.size > 0) {
            translation = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
          }
        }

        if (translation) {
          translations[lang] = translation;
          assignedByLang[lang].add(translation);
        } else {
          translations[lang] = enAbility;
          console.warn(`⚠️  No ${lang.toUpperCase()} translation found for ability "${enAbility}", using English`);
        }
      }

      await prisma.ability.create({
        data: {
          keyEn,
          translations: {
            create: Object.entries(translations).map(([language, name]) => ({ language, name })),
          },
        },
      });

      importedCount++;
      if (importedCount % 10 === 0) {
        console.log(`⏳ Imported ${importedCount} abilities...`);
      }
    } catch (error) {
      console.error(`❌ Error importing ability "${enAbility}":`, error);
    }
  }

  console.log(`✅ Imported ${importedCount} abilities (skipped ${skippedCount} existing)`);
}

/**
 * Main import function
 */
async function main() {
  try {
    console.log('🚀 Starting abilities and subtypes import (DB-derived)...\n');

    // Subtypes first (smaller dataset, easier to debug). Order between the two doesn't
    // really matter — both read from CardTranslation independently.
    await importSubtypes();
    await importAbilities();

    console.log('\n🎉 Import completed successfully!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

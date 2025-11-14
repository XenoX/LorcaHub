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
const CATALOG_URL = 'https://api.lorcana.ravensburger.com/v3/catalog';

interface SearchFilterTerm {
  term_in_search_filter: string;
}

interface SearchFilters {
  character_abilities?: SearchFilterTerm[];
  action_abilities?: SearchFilterTerm[];
  item_abilities?: SearchFilterTerm[];
  location_abilities?: SearchFilterTerm[];
  character_subtypes?: SearchFilterTerm[];
  action_subtypes?: SearchFilterTerm[];
  item_subtypes?: SearchFilterTerm[];
  location_subtypes?: SearchFilterTerm[];
}

interface Catalog {
  search_filters: SearchFilters;
}

/**
 * Fetch catalog from Ravensburger API
 */
async function fetchCatalog(language: string): Promise<Catalog> {
  console.log(`📥 Fetching ${language.toUpperCase()} catalog...`);
  const response = await fetch(`${CATALOG_URL}/${language}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch catalog for ${language}: ${response.statusText}`);
  }

  return response.json() as Promise<Catalog>;
}

/**
 * Extract all abilities from search_filters
 */
function extractAbilities(searchFilters: SearchFilters): string[] {
  const abilities = [
    ...(searchFilters.character_abilities || []),
    ...(searchFilters.action_abilities || []),
    ...(searchFilters.item_abilities || []),
    ...(searchFilters.location_abilities || []),
  ].map(term => term.term_in_search_filter);

  // Deduplicate
  return [...new Set(abilities)].filter(a => a && a.trim() !== '');
}

/**
 * Extract all subtypes from search_filters
 */
function extractSubtypes(searchFilters: SearchFilters): string[] {
  const subtypes = [
    ...(searchFilters.character_subtypes || []),
    ...(searchFilters.action_subtypes || []),
    ...(searchFilters.item_subtypes || []),
    ...(searchFilters.location_subtypes || []),
  ].map(term => term.term_in_search_filter);

  // Deduplicate
  return [...new Set(subtypes)].filter(s => s && s.trim() !== '');
}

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
 * Import abilities
 */
async function importAbilities(catalogs: Record<string, Catalog>) {
  console.log('\n📦 Importing abilities...');

  const enAbilities = extractAbilities(catalogs.en.search_filters);
  console.log(`Found ${enAbilities.length} unique abilities in English catalog`);

  let importedCount = 0;
  let skippedCount = 0;

  for (const enAbility of enAbilities) {
    try {
      const keyEn = createSlug(enAbility);

      // Check if already exists
      const existing = await prisma.ability.findUnique({
        where: { keyEn },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      // Find translations in all languages
      const translations: Record<string, string> = {
        en: enAbility,
      };

      // For each language, find the ability in the same position
      for (const lang of LANGUAGES) {
        if (lang === 'en') continue;

        const langAbilities = extractAbilities(catalogs[lang].search_filters);
        const index = enAbilities.indexOf(enAbility);

        if (index >= 0 && index < langAbilities.length) {
          translations[lang] = langAbilities[index];
        } else {
          // Fallback to English if translation not found
          translations[lang] = enAbility;
          console.warn(`⚠️  No ${lang.toUpperCase()} translation found for ability "${enAbility}", using English`);
        }
      }

      // Create ability with translations
      await prisma.ability.create({
        data: {
          keyEn,
          translations: {
            create: Object.entries(translations).map(([language, name]) => ({
              language,
              name,
            })),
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
 * Import subtypes
 */
async function importSubtypes(catalogs: Record<string, Catalog>) {
  console.log('\n📦 Importing subtypes...');

  const enSubtypes = extractSubtypes(catalogs.en.search_filters);
  console.log(`Found ${enSubtypes.length} unique subtypes in English catalog`);

  let importedCount = 0;
  let skippedCount = 0;

  for (const enSubtype of enSubtypes) {
    try {
      const keyEn = createSlug(enSubtype);

      // Check if already exists
      const existing = await prisma.subtype.findUnique({
        where: { keyEn },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      // Find translations in all languages
      const translations: Record<string, string> = {
        en: enSubtype,
      };

      // For each language, find the subtype in the same position
      for (const lang of LANGUAGES) {
        if (lang === 'en') continue;

        const langSubtypes = extractSubtypes(catalogs[lang].search_filters);
        const index = enSubtypes.indexOf(enSubtype);

        if (index >= 0 && index < langSubtypes.length) {
          translations[lang] = langSubtypes[index];
        } else {
          // Fallback to English if translation not found
          translations[lang] = enSubtype;
          console.warn(`⚠️  No ${lang.toUpperCase()} translation found for subtype "${enSubtype}", using English`);
        }
      }

      // Create subtype with translations
      await prisma.subtype.create({
        data: {
          keyEn,
          translations: {
            create: Object.entries(translations).map(([language, name]) => ({
              language,
              name,
            })),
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
 * Main import function
 */
async function main() {
  try {
    console.log('🚀 Starting abilities and subtypes import...\n');

    // Fetch all catalogs
    const catalogs: Record<string, Catalog> = {};

    for (const lang of LANGUAGES) {
      catalogs[lang] = await fetchCatalog(lang);
    }

    console.log('✅ All catalogs fetched\n');

    // Import abilities
    await importAbilities(catalogs);

    // Import subtypes
    await importSubtypes(catalogs);

    console.log('\n🎉 Import completed successfully!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the import
main();

import { PrismaClient } from '@prisma/client';
import { b2Storage } from '../services/storage/B2StorageService';

/**
 * Script to fix card images with wrong B2 paths
 *
 * Some images were uploaded with wrong setCode (e.g., Q1, Q2 instead of actual set number)
 * This script finds those images and re-uploads them with the correct path.
 *
 * Usage:
 *   npx tsx src/scripts/fixWrongB2Paths.ts           # Dry run (show what would be fixed)
 *   npx tsx src/scripts/fixWrongB2Paths.ts --fix     # Actually fix the images
 */

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const fixFlag = args.includes('--fix');

interface FixStats {
  total: number;
  fixed: number;
  skipped: number;
  failed: number;
  errors: Array<{ cardId: string; language: string; error: string }>;
}

/**
 * Extract setCode from B2 URL path
 * URL format: https://f003.backblazeb2.com/file/lorcahub-card-images/fr/Q2/29_hash.jpg
 * Returns: Q2
 */
function extractSetCodeFromUrl(url: string): string | null {
  const match = url.match(/backblazeb2\.com\/file\/[^/]+\/[^/]+\/([^/]+)\//);
  return match ? match[1] : null;
}

async function fixWrongB2Paths() {
  console.log('🔍 Finding card images with wrong B2 paths...\n');

  if (!fixFlag) {
    console.log('ℹ️  Dry run mode. Use --fix flag to actually fix the images.\n');
  }

  const stats: FixStats = {
    total: 0,
    fixed: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  try {
    // Find all cards with B2 images
    const allCards = await prisma.card.findMany({
      include: {
        translations: {
          where: {
            imageUrl: {
              contains: 'backblazeb2.com',
            },
          },
        },
      },
    });

    // Filter cards where URL setCode doesn't match card setCode
    const cardsWithWrongPaths = allCards.filter(card => {
      return card.translations.some(translation => {
        const urlSetCode = extractSetCodeFromUrl(translation.imageUrl);
        return urlSetCode && urlSetCode !== card.setCode;
      });
    });

    // Also filter translations to only include wrong ones
    const cardsToFix = cardsWithWrongPaths.map(card => ({
      ...card,
      translations: card.translations.filter(translation => {
        const urlSetCode = extractSetCodeFromUrl(translation.imageUrl);
        return urlSetCode && urlSetCode !== card.setCode;
      }),
    }));

    console.log(`📊 Found ${cardsToFix.length} cards with wrong paths\n`);

    const totalTranslations = cardsToFix.reduce(
      (sum, card) => sum + card.translations.length,
      0
    );
    console.log(`📊 Total translations to fix: ${totalTranslations}\n`);

    if (!fixFlag) {
      // Dry run - just show what would be fixed
      console.log('═══════════════════════════════════════════════');
      console.log('CARDS TO FIX:');
      console.log('═══════════════════════════════════════════════\n');

      for (const card of cardsToFix) {
        console.log(`Card ${card.number}/${card.setCode} (${card.id}):`);
        for (const translation of card.translations) {
          const urlSetCode = extractSetCodeFromUrl(translation.imageUrl) || 'unknown';
          console.log(`  ${translation.language}: ${urlSetCode} → ${card.setCode}`);
          stats.total++;
        }
      }

      console.log('\n═══════════════════════════════════════════════');
      console.log(`Total: ${stats.total} translations to fix`);
      console.log('Run with --fix flag to apply changes');
      console.log('═══════════════════════════════════════════════\n');
      return;
    }

    // Actually fix the images
    for (const card of cardsToFix) {
      console.log(`\n📦 Fixing card ${card.number}/${card.setCode} (${card.id})`);

      for (const translation of card.translations) {
        stats.total++;

        try {
          console.log(`  📥 Re-uploading ${translation.language} image...`);

          // Upload image to B2 with correct setCode
          const b2Url = await b2Storage.uploadCardImage(
            translation.imageUrl,
            translation.language,
            card.setCode,
            card.number,
            card.variant
          );

          // Update database with new B2 URL
          await prisma.cardTranslation.update({
            where: { id: translation.id },
            data: { imageUrl: b2Url },
          });

          console.log(`  ✓ ${translation.language}: ${b2Url}`);
          stats.fixed++;
        } catch (error: any) {
          console.error(`  ✗ ${translation.language}: ${error.message}`);
          stats.failed++;
          stats.errors.push({
            cardId: `${card.number}/${card.setCode}`,
            language: translation.language,
            error: error.message,
          });
        }

        // Add small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    // Print summary
    console.log('\n\n═══════════════════════════════════════════════');
    console.log('📊 FIX SUMMARY');
    console.log('═══════════════════════════════════════════════');
    console.log(`Total images processed: ${stats.total}`);
    console.log(`✓ Fixed: ${stats.fixed}`);
    console.log(`✗ Failed: ${stats.failed}`);
    console.log('═══════════════════════════════════════════════\n');

    // Print errors if any
    if (stats.errors.length > 0) {
      console.log('❌ ERRORS:\n');
      stats.errors.forEach(({ cardId, language, error }) => {
        console.log(`  • ${cardId} (${language}): ${error}`);
      });
      console.log('');
    }

    console.log('✅ Fix completed!\n');
  } catch (error: any) {
    console.error('\n❌ Fix failed:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run fix
fixWrongB2Paths()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

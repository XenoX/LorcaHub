import { PrismaClient } from '@prisma/client';
import { b2Storage } from '../services/storage/B2StorageService';

/**
 * Script to migrate card images to Backblaze B2
 *
 * Usage:
 *   npx tsx src/scripts/migrateImagesToB2.ts           # Normal run (skip images already on B2)
 *   npx tsx src/scripts/migrateImagesToB2.ts --force   # Force re-upload all images
 */

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const forceFlag = args.includes('--force');

interface MigrationStats {
  total: number;
  uploaded: number;
  skipped: number;
  failed: number;
  errors: Array<{ cardId: string; language: string; error: string }>;
}

async function migrateImagesToB2() {
  console.log('🚀 Starting image migration to Backblaze B2...\n');

  if (forceFlag) {
    console.log('⚠️  Force mode enabled: will re-upload all images\n');
  }

  const stats: MigrationStats = {
    total: 0,
    uploaded: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  try {
    // Fetch all cards with their translations
    const cards = await prisma.card.findMany({
      include: {
        translations: true,
      },
    });

    console.log(`📊 Found ${cards.length} cards to process\n`);

    // Process each card
    for (const card of cards) {
      // Skip Q set cards (Q1, Q2, etc.) that are not SPECIAL rarity
      // These are reprints and we don't want to overwrite the original card URLs
      if (card.setCode.startsWith('Q') && card.rarity !== 'SPECIAL') {
        console.log(`\n⏭️  Skipping card ${card.number}/${card.setCode}: Q set non-SPECIAL reprint`);
        for (const translation of card.translations) {
          stats.total++;
          stats.skipped++;
        }
        continue;
      }

      console.log(`\n📦 Processing card ${card.number}/${card.setCode} (${card.id})`);

      // Process each translation (language)
      for (const translation of card.translations) {
        stats.total++;

        // Skip if no image URL
        if (!translation.imageUrl) {
          console.log(`  ⏭️  Skipping ${translation.language}: no image URL`);
          stats.skipped++;
          continue;
        }

        // Skip if already using B2 URL or Cloudflare CDN (unless --force is set)
        if (!forceFlag && (translation.imageUrl.includes('backblazeb2.com') || translation.imageUrl.includes('images.lorcahub.com'))) {
          console.log(`  ✓ Skipping ${translation.language}: already on B2`);
          stats.skipped++;
          continue;
        }

        try {
          console.log(`  📥 Uploading ${translation.language} image...`);

          // Upload image to B2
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
          stats.uploaded++;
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
    console.log('📊 MIGRATION SUMMARY');
    console.log('═══════════════════════════════════════════════');
    console.log(`Total images processed: ${stats.total}`);
    console.log(`✓ Uploaded: ${stats.uploaded}`);
    console.log(`⏭️  Skipped: ${stats.skipped}`);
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

    console.log('✅ Migration completed!\n');
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migrateImagesToB2()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

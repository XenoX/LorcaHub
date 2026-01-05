import { PrismaClient } from '@prisma/client';

/**
 * Script to migrate B2 image URLs to Cloudflare CDN domain
 *
 * This script replaces old B2 URLs like:
 *   https://f003.backblazeb2.com/file/lorcahub-card-images/en/1/42_abc123.jpg
 * With new Cloudflare URLs like:
 *   https://images.lorcahub.com/en/1/42_abc123.jpg
 *
 * Usage:
 *   npx tsx src/scripts/migrateB2UrlsToCloudflare.ts                    # Dry run (shows what would change)
 *   npx tsx src/scripts/migrateB2UrlsToCloudflare.ts --apply            # Apply changes
 */

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const applyChanges = args.includes('--apply');

// Configuration
const OLD_B2_BASE = 'https://f003.backblazeb2.com/file/lorcahub-card-images';
const NEW_CLOUDFLARE_BASE = 'https://images.lorcahub.com';

interface MigrationStats {
  cardImageUrl: number;
  cardImageFoilUrl: number;
  cardTranslations: number;
  tournamentImages: number;
  teamLogos: number;
}

function migrateUrl(url: string | null): string | null {
  if (!url) return null;
  if (!url.startsWith(OLD_B2_BASE)) return null; // Not a B2 URL to migrate
  return url.replace(OLD_B2_BASE, NEW_CLOUDFLARE_BASE);
}

async function migrateB2UrlsToCloudflare() {
  console.log('🚀 Starting B2 to Cloudflare URL migration...\n');

  if (!applyChanges) {
    console.log('⚠️  DRY RUN MODE: No changes will be applied');
    console.log('   Run with --apply to actually update the database\n');
  }

  const stats: MigrationStats = {
    cardImageUrl: 0,
    cardImageFoilUrl: 0,
    cardTranslations: 0,
    tournamentImages: 0,
    teamLogos: 0,
  };

  try {
    // 1. Migrate Card.imageUrl and Card.imageFoilUrl
    console.log('📦 Processing Card table...');
    const cards = await prisma.card.findMany({
      where: {
        OR: [
          { imageUrl: { startsWith: OLD_B2_BASE } },
          { imageFoilUrl: { startsWith: OLD_B2_BASE } },
        ],
      },
    });

    for (const card of cards) {
      const newImageUrl = migrateUrl(card.imageUrl);
      const newImageFoilUrl = migrateUrl(card.imageFoilUrl);

      if (newImageUrl || newImageFoilUrl) {
        if (newImageUrl) stats.cardImageUrl++;
        if (newImageFoilUrl) stats.cardImageFoilUrl++;

        if (applyChanges) {
          await prisma.card.update({
            where: { id: card.id },
            data: {
              ...(newImageUrl && { imageUrl: newImageUrl }),
              ...(newImageFoilUrl && { imageFoilUrl: newImageFoilUrl }),
            },
          });
        }
      }
    }
    console.log(`   ✓ Found ${stats.cardImageUrl} imageUrl + ${stats.cardImageFoilUrl} imageFoilUrl to migrate\n`);

    // 2. Migrate CardTranslation.imageUrl
    console.log('📦 Processing CardTranslation table...');
    const translations = await prisma.cardTranslation.findMany({
      where: {
        imageUrl: { startsWith: OLD_B2_BASE },
      },
    });

    for (const translation of translations) {
      const newImageUrl = migrateUrl(translation.imageUrl);
      if (newImageUrl) {
        stats.cardTranslations++;
        if (applyChanges) {
          await prisma.cardTranslation.update({
            where: { id: translation.id },
            data: { imageUrl: newImageUrl },
          });
        }
      }
    }
    console.log(`   ✓ Found ${stats.cardTranslations} translations to migrate\n`);

    // 3. Migrate Tournament.imageUrl
    console.log('📦 Processing Tournament table...');
    const tournaments = await prisma.tournament.findMany({
      where: {
        imageUrl: { startsWith: OLD_B2_BASE },
      },
    });

    for (const tournament of tournaments) {
      const newImageUrl = migrateUrl(tournament.imageUrl);
      if (newImageUrl) {
        stats.tournamentImages++;
        if (applyChanges) {
          await prisma.tournament.update({
            where: { id: tournament.id },
            data: { imageUrl: newImageUrl },
          });
        }
      }
    }
    console.log(`   ✓ Found ${stats.tournamentImages} tournament images to migrate\n`);

    // 4. Migrate Team.logoUrl (if exists)
    console.log('📦 Processing Team table...');
    try {
      const teams = await prisma.team.findMany({
        where: {
          logoUrl: { startsWith: OLD_B2_BASE },
        },
      });

      for (const team of teams) {
        const newLogoUrl = migrateUrl(team.logoUrl);
        if (newLogoUrl) {
          stats.teamLogos++;
          if (applyChanges) {
            await prisma.team.update({
              where: { id: team.id },
              data: { logoUrl: newLogoUrl },
            });
          }
        }
      }
      console.log(`   ✓ Found ${stats.teamLogos} team logos to migrate\n`);
    } catch {
      console.log('   ⏭️  Team table not found or no logoUrl field, skipping\n');
    }

    // Print summary
    const total =
      stats.cardImageUrl +
      stats.cardImageFoilUrl +
      stats.cardTranslations +
      stats.tournamentImages +
      stats.teamLogos;

    console.log('\n═══════════════════════════════════════════════');
    console.log('📊 MIGRATION SUMMARY');
    console.log('═══════════════════════════════════════════════');
    console.log(`Card.imageUrl:          ${stats.cardImageUrl}`);
    console.log(`Card.imageFoilUrl:      ${stats.cardImageFoilUrl}`);
    console.log(`CardTranslation:        ${stats.cardTranslations}`);
    console.log(`Tournament.imageUrl:    ${stats.tournamentImages}`);
    console.log(`Team.logoUrl:           ${stats.teamLogos}`);
    console.log('───────────────────────────────────────────────');
    console.log(`TOTAL:                  ${total}`);
    console.log('═══════════════════════════════════════════════\n');

    if (applyChanges) {
      console.log('✅ Migration completed! All URLs have been updated.\n');
    } else {
      console.log('ℹ️  Dry run completed. Run with --apply to update the database.\n');
    }
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migrateB2UrlsToCloudflare()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

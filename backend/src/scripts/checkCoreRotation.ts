#!/usr/bin/env tsx

import { prisma } from '../config/database';

/**
 * Script to check CORE format rotation and invalidate decks
 * that contain cards no longer allowed in CORE format.
 *
 * Usage:
 *   npm run check:core-rotation
 *   npm run check:core-rotation -- --dry-run
 *   npm run check:core-rotation -- --verbose
 *   npm run check:core-rotation -- --batch-size=100
 */

// Parse CLI arguments
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const VERBOSE = args.includes('--verbose');

// Parse batch size from --batch-size=N argument
function parseBatchSize(): number {
  const batchSizeArg = args.find((a) => a.startsWith('--batch-size='));
  if (batchSizeArg) {
    const size = parseInt(batchSizeArg.split('=')[1], 10);
    if (!isNaN(size) && size > 0) {
      return size;
    }
  }
  return 50; // Default batch size
}

const BATCH_SIZE = parseBatchSize();

interface RotationStats {
  totalDecksProcessed: number;
  decksInvalidated: number;
  decksUnchanged: number;
  cardsRotatedOut: Map<string, number>;
}

interface DeckCardWithCard {
  card: {
    id: string;
    coreAllowed: boolean;
    translations: Array<{ name: string }>;
  };
}

/**
 * Get the card name from translations (English preferred)
 */
function getCardName(card: DeckCardWithCard['card']): string {
  return card.translations[0]?.name ?? 'Unknown';
}

/**
 * Check if a deck has any rotated cards in its main deck
 */
function checkDeckForRotatedCards(deckCards: DeckCardWithCard[]): {
  isValid: boolean;
  rotatedCards: string[];
} {
  const rotatedCards: string[] = [];

  for (const deckCard of deckCards) {
    if (!deckCard.card.coreAllowed) {
      rotatedCards.push(getCardName(deckCard.card));
    }
  }

  return {
    isValid: rotatedCards.length === 0,
    rotatedCards,
  };
}

/**
 * Print summary statistics
 */
function printSummary(stats: RotationStats): void {
  console.log('\n' + '='.repeat(50));
  console.log('📊 CORE Rotation Check Summary:');
  console.log(`   📚 Total decks checked: ${stats.totalDecksProcessed}`);
  console.log(`   ❌ Decks invalidated: ${stats.decksInvalidated}`);
  console.log(`   ✅ Decks unchanged: ${stats.decksUnchanged}`);

  if (stats.cardsRotatedOut.size > 0) {
    console.log('\n   🃏 Cards causing invalidation:');
    const sorted = [...stats.cardsRotatedOut.entries()].sort(
      (a, b) => b[1] - a[1]
    );
    for (const [cardName, count] of sorted) {
      console.log(`      - ${cardName}: ${count} deck(s)`);
    }
  }
  console.log('='.repeat(50));
}

/**
 * Main function to check CORE rotation
 */
async function checkCoreRotation(): Promise<void> {
  console.log('🔄 Starting CORE format rotation check...\n');

  if (DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No changes will be made\n');
  }

  console.log(`📦 Batch size: ${BATCH_SIZE}\n`);

  const stats: RotationStats = {
    totalDecksProcessed: 0,
    decksInvalidated: 0,
    decksUnchanged: 0,
    cardsRotatedOut: new Map(),
  };

  try {
    // Count total valid CORE decks
    const totalCount = await prisma.deck.count({
      where: { isValid: true, format: 'CORE' },
    });

    console.log(`📚 Found ${totalCount} valid CORE decks to check\n`);

    if (totalCount === 0) {
      console.log('✅ No valid CORE decks to check. Exiting.');
      return;
    }

    let offset = 0;
    let batchNumber = 0;

    // Process in batches
    while (true) {
      batchNumber++;

      const decks = await prisma.deck.findMany({
        where: { isValid: true, format: 'CORE' },
        include: {
          deckCards: {
            where: { isSideboard: false }, // Main deck only
            include: {
              card: {
                select: {
                  id: true,
                  coreAllowed: true,
                  translations: {
                    where: { language: 'en' },
                    select: { name: true },
                  },
                },
              },
            },
          },
        },
        skip: offset,
        take: BATCH_SIZE,
        orderBy: { id: 'asc' },
      });

      if (decks.length === 0) break;

      console.log(
        `📦 Batch ${batchNumber}: Processing decks ${offset + 1} to ${offset + decks.length}...`
      );

      const deckIdsToInvalidate: string[] = [];

      for (const deck of decks) {
        stats.totalDecksProcessed++;
        const result = checkDeckForRotatedCards(deck.deckCards);

        if (!result.isValid) {
          deckIdsToInvalidate.push(deck.id);
          stats.decksInvalidated++;

          // Track rotated cards
          for (const cardName of result.rotatedCards) {
            stats.cardsRotatedOut.set(
              cardName,
              (stats.cardsRotatedOut.get(cardName) || 0) + 1
            );
          }

          if (VERBOSE) {
            console.log(
              `   ❌ "${deck.name}" (${deck.id}): ${result.rotatedCards.join(', ')}`
            );
          }
        } else {
          stats.decksUnchanged++;
        }
      }

      // Batch update
      if (deckIdsToInvalidate.length > 0 && !DRY_RUN) {
        await prisma.deck.updateMany({
          where: { id: { in: deckIdsToInvalidate } },
          data: { isValid: false },
        });
      }

      console.log(
        `   ✓ Invalidated: ${deckIdsToInvalidate.length}, Unchanged: ${decks.length - deckIdsToInvalidate.length}`
      );

      offset += BATCH_SIZE;
    }

    // Print summary
    printSummary(stats);

    if (DRY_RUN) {
      console.log('\n⚠️  DRY RUN - No changes were made to the database.');
    }
  } catch (error) {
    console.error('❌ Error during rotation check:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
checkCoreRotation().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

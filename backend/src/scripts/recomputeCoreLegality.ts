#!/usr/bin/env tsx

import { prisma } from '../config/database';
import { connectRedis, redisClient } from '../config/redis';
import {
  computeCoreLegalSetCodes,
  deriveCoreAllowedGuarded,
} from '../utils/coreRotation';
import { DeckValidator } from '../services/deck/DeckValidator';

/**
 * Recomputes CORE legality for sets and cards using the date-based rotation guard,
 * then re-validates decks (both directions) so wrongly-rotated decks become valid again.
 *
 * Fixes data where a source prematurely flagged a block as rotated out of CORE before
 * the triggering set actually released — which blocked CORE tournament sign-ups.
 *
 * Usage:
 *   npm run recompute:core-legality
 *   npm run recompute:core-legality -- --dry-run
 *   npm run recompute:core-legality -- --verbose
 *   npm run recompute:core-legality -- --batch-size=200
 */

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const VERBOSE = args.includes('--verbose');

function parseBatchSize(): number {
  const arg = args.find((a) => a.startsWith('--batch-size='));
  if (arg) {
    const size = parseInt(arg.split('=')[1], 10);
    if (!Number.isNaN(size) && size > 0) return size;
  }
  return 100;
}

const BATCH_SIZE = parseBatchSize();

/**
 * Same rule as DeckService.calculateDeckFormat: a deck is CORE only if every main-deck
 * card is CORE-legal, otherwise INFINITY.
 */
function calculateDeckFormat(
  mainDeckCards: Array<{ card: { coreAllowed: boolean } }>
): 'CORE' | 'INFINITY' {
  if (mainDeckCards.length === 0) return 'CORE';
  const hasNonCoreCard = mainDeckCards.some((dc) => !dc.card.coreAllowed);
  return hasNonCoreCard ? 'INFINITY' : 'CORE';
}

async function recomputeSets(coreLegalSetCodes: Set<string>): Promise<number> {
  const sets = await prisma.set.findMany({
    select: { id: true, setCode: true, coreAllowed: true },
  });

  let changed = 0;
  for (const set of sets) {
    const next = deriveCoreAllowedGuarded({
      sourceCoreAllowed: set.coreAllowed,
      setCode: set.setCode,
      coreBannedSince: null,
      coreLegalSetCodes,
    });
    if (next !== set.coreAllowed) {
      changed++;
      if (VERBOSE) {
        console.log(`   📦 Set ${set.setCode}: coreAllowed ${set.coreAllowed} → ${next}`);
      }
      if (!DRY_RUN) {
        await prisma.set.update({ where: { id: set.id }, data: { coreAllowed: next } });
      }
    }
  }
  return changed;
}

async function recomputeCards(coreLegalSetCodes: Set<string>): Promise<number> {
  const cards = await prisma.card.findMany({
    select: { id: true, setCode: true, coreAllowed: true, coreBannedSince: true },
  });

  const toEnable: string[] = [];
  const toDisable: string[] = [];

  for (const card of cards) {
    const next = deriveCoreAllowedGuarded({
      sourceCoreAllowed: card.coreAllowed,
      setCode: card.setCode,
      coreBannedSince: card.coreBannedSince,
      coreLegalSetCodes,
    });
    if (next !== card.coreAllowed) {
      (next ? toEnable : toDisable).push(card.id);
    }
  }

  console.log(`   🃏 Cards to re-enable CORE: ${toEnable.length}, to rotate out: ${toDisable.length}`);

  if (!DRY_RUN) {
    for (let i = 0; i < toEnable.length; i += BATCH_SIZE) {
      await prisma.card.updateMany({
        where: { id: { in: toEnable.slice(i, i + BATCH_SIZE) } },
        data: { coreAllowed: true },
      });
    }
    for (let i = 0; i < toDisable.length; i += BATCH_SIZE) {
      await prisma.card.updateMany({
        where: { id: { in: toDisable.slice(i, i + BATCH_SIZE) } },
        data: { coreAllowed: false },
      });
    }
  }

  return toEnable.length + toDisable.length;
}

async function revalidateDecks(): Promise<{ checked: number; updated: number }> {
  let offset = 0;
  let checked = 0;
  let updated = 0;

  while (true) {
    const decks = await prisma.deck.findMany({
      include: {
        deckCards: {
          include: {
            card: {
              select: {
                coreAllowed: true,
                infinityAllowed: true,
                colors: true,
                translations: { where: { language: 'en' }, select: { name: true, language: true } },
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

    for (const deck of decks) {
      checked++;
      const mainDeckCards = deck.deckCards.filter((dc) => !dc.isSideboard);
      const newFormat = calculateDeckFormat(mainDeckCards);
      // Validate against the freshly computed format (more correct than trusting the old one).
      const isValid = DeckValidator.validateDeck({ ...deck, format: newFormat });

      if (deck.format !== newFormat || deck.isValid !== isValid) {
        updated++;
        if (VERBOSE) {
          console.log(
            `   ♻️  Deck ${deck.id} "${deck.name}": ${deck.format}/${deck.isValid} → ${newFormat}/${isValid}`
          );
        }
        if (!DRY_RUN) {
          await prisma.deck.update({
            where: { id: deck.id },
            data: { format: newFormat, isValid },
          });
        }
      }
    }

    offset += BATCH_SIZE;
  }

  return { checked, updated };
}

async function reloadCaches(): Promise<void> {
  console.log('\n🔄 Reloading caches...');
  // Note: the cache services reuse the shared Prisma singleton, so we must NOT disconnect
  // it here (unlike the import scripts, which use a dedicated client).
  await connectRedis();

  const { CardCacheService } = await import('../services/cards/CardCacheService');
  const { ReferenceDataCacheService } = await import('../services/cards/ReferenceDataCacheService');

  const cardResult = await CardCacheService.reloadCache();
  console.log(
    cardResult.success
      ? `✅ Card cache reloaded (${cardResult.stats.cardCount} cards)`
      : '⚠️  Card cache reload failed (will cache on demand)'
  );

  const refResult = await ReferenceDataCacheService.reloadCache();
  console.log(
    refResult.success
      ? '✅ Reference data cache reloaded (sets/legality)'
      : '⚠️  Reference data cache reload failed (will cache on demand)'
  );
}

async function main(): Promise<void> {
  console.log('🔄 Recomputing CORE legality (date-based rotation guard)...\n');
  if (DRY_RUN) console.log('⚠️  DRY RUN MODE - No changes will be made\n');
  console.log(`📦 Batch size: ${BATCH_SIZE}\n`);

  try {
    const sets = await prisma.set.findMany({
      select: { setCode: true, type: true, releaseDate: true },
    });
    const coreLegalSetCodes = computeCoreLegalSetCodes(sets, new Date());
    console.log(`🛡️  CORE-legal sets (by release date): ${[...coreLegalSetCodes].sort().join(', ')}\n`);

    const setsChanged = await recomputeSets(coreLegalSetCodes);
    console.log(`✅ Sets updated: ${setsChanged}`);

    const cardsChanged = await recomputeCards(coreLegalSetCodes);
    console.log(`✅ Cards updated: ${cardsChanged}`);

    const deckStats = await revalidateDecks();
    console.log(`✅ Decks checked: ${deckStats.checked}, updated: ${deckStats.updated}`);

    if (!DRY_RUN && (cardsChanged > 0 || setsChanged > 0)) {
      await reloadCaches();
    } else if (DRY_RUN) {
      console.log('\n⚠️  DRY RUN - No changes were made, caches untouched.');
    }

    console.log('\n🎉 Recompute completed.');
  } catch (error) {
    console.error('❌ Error during recompute:', error);
    process.exitCode = 1;
  } finally {
    // Close every open handle so the process actually exits (an open Redis/Prisma
    // connection otherwise keeps the event loop alive and hangs the script).
    await prisma.$disconnect();
    try {
      if (redisClient.isOpen) await redisClient.quit();
    } catch {
      /* redis was never connected (e.g. dry-run) */
    }
  }
}

main().then(() => process.exit(process.exitCode ?? 0));

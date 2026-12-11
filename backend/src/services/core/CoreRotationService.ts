import { prisma } from '../../config/database';
import { connectRedis } from '../../config/redis';
import {
  buildCoreLegalityContext,
  deriveCoreAllowedByDate,
  type CoreLegalityContext,
} from '../../utils/coreRotation';
import { DeckValidator } from '../deck/DeckValidator';

/**
 * Recomputes CORE legality for sets, cards and decks using the date-authoritative rotation
 * model ({@link buildCoreLegalityContext}). This is the single implementation shared by the
 * CLI script (`npm run recompute:core-legality`) and the in-app daily scheduler.
 *
 * It reuses the shared Prisma singleton and never disconnects it — the caller (long-running
 * server, or the CLI wrapper) owns the connection lifecycle.
 */

export interface RecomputeOptions {
  /** When true, compute and log the diff but write nothing. */
  dryRun?: boolean;
  /** Log every changed set/card/deck. */
  verbose?: boolean;
  /** Batch size for bulk updates / deck pagination. */
  batchSize?: number;
  /** Clock to evaluate the rotation window against (defaults to now). */
  now?: Date;
  /** Reload the Redis caches after a real change (defaults to true). */
  reloadCaches?: boolean;
}

export interface RecomputeStats {
  coreLegalSetCodes: string[];
  setsChanged: number;
  cardsChanged: number;
  decksChecked: number;
  decksUpdated: number;
}

/**
 * Same rule as DeckService.calculateDeckFormat: a deck is CORE only if every main-deck card
 * is CORE-legal, otherwise INFINITY.
 */
function calculateDeckFormat(
  mainDeckCards: Array<{ card: { coreAllowed: boolean } }>
): 'CORE' | 'INFINITY' {
  if (mainDeckCards.length === 0) return 'CORE';
  const hasNonCoreCard = mainDeckCards.some((dc) => !dc.card.coreAllowed);
  return hasNonCoreCard ? 'INFINITY' : 'CORE';
}

async function recomputeSets(
  context: CoreLegalityContext,
  opts: Required<Pick<RecomputeOptions, 'dryRun' | 'verbose'>>
): Promise<number> {
  const sets = await prisma.set.findMany({
    select: { id: true, setCode: true, coreAllowed: true },
  });

  let changed = 0;
  for (const set of sets) {
    const next = deriveCoreAllowedByDate({
      sourceCoreAllowed: set.coreAllowed,
      setCode: set.setCode,
      coreBannedSince: null,
      context,
    });
    if (next !== set.coreAllowed) {
      changed++;
      if (opts.verbose) {
        console.log(`   📦 Set ${set.setCode}: coreAllowed ${set.coreAllowed} → ${next}`);
      }
      if (!opts.dryRun) {
        await prisma.set.update({ where: { id: set.id }, data: { coreAllowed: next } });
      }
    }
  }
  return changed;
}

async function recomputeCards(
  context: CoreLegalityContext,
  opts: Required<Pick<RecomputeOptions, 'dryRun' | 'batchSize'>>
): Promise<number> {
  const cards = await prisma.card.findMany({
    select: { id: true, setCode: true, coreAllowed: true, coreBannedSince: true },
  });

  const toEnable: string[] = [];
  const toDisable: string[] = [];

  for (const card of cards) {
    const next = deriveCoreAllowedByDate({
      sourceCoreAllowed: card.coreAllowed,
      setCode: card.setCode,
      coreBannedSince: card.coreBannedSince,
      context,
    });
    if (next !== card.coreAllowed) {
      (next ? toEnable : toDisable).push(card.id);
    }
  }

  console.log(
    `   🃏 Cards to re-enable CORE: ${toEnable.length}, to rotate out: ${toDisable.length}`
  );

  if (!opts.dryRun) {
    for (let i = 0; i < toEnable.length; i += opts.batchSize) {
      await prisma.card.updateMany({
        where: { id: { in: toEnable.slice(i, i + opts.batchSize) } },
        data: { coreAllowed: true },
      });
    }
    for (let i = 0; i < toDisable.length; i += opts.batchSize) {
      await prisma.card.updateMany({
        where: { id: { in: toDisable.slice(i, i + opts.batchSize) } },
        data: { coreAllowed: false },
      });
    }
  }

  return toEnable.length + toDisable.length;
}

async function revalidateDecks(
  opts: Required<Pick<RecomputeOptions, 'dryRun' | 'verbose' | 'batchSize'>>
): Promise<{ checked: number; updated: number }> {
  let offset = 0;
  let checked = 0;
  let updated = 0;

  while (true) {
    const decks = await prisma.deck.findMany({
      // Lists have no format rules
      where: { kind: 'DECK' },
      include: {
        deckCards: {
          include: {
            card: {
              select: {
                coreAllowed: true,
                infinityAllowed: true,
                colors: true,
                translations: {
                  where: { language: 'en' },
                  select: { name: true, language: true, subtypes: true },
                },
              },
            },
          },
        },
      },
      skip: offset,
      take: opts.batchSize,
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
        if (opts.verbose) {
          console.log(
            `   ♻️  Deck ${deck.id} "${deck.name}": ${deck.format}/${deck.isValid} → ${newFormat}/${isValid}`
          );
        }
        if (!opts.dryRun) {
          await prisma.deck.update({
            where: { id: deck.id },
            data: { format: newFormat, isValid },
          });
        }
      }
    }

    offset += opts.batchSize;
  }

  return { checked, updated };
}

async function reloadCaches(): Promise<void> {
  console.log('🔄 Reloading caches...');
  // The cache services reuse the shared Prisma singleton, so we must NOT disconnect it here.
  // connectRedis() is idempotent — a no-op when the server already holds the connection.
  await connectRedis();

  const { CardCacheService } = await import('../cards/CardCacheService');
  const { ReferenceDataCacheService } = await import('../cards/ReferenceDataCacheService');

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

/**
 * Recomputes CORE legality end-to-end (sets → cards → decks) and, on a real change, reloads
 * the caches so a live server serves the new legality immediately. Idempotent: a no-op on
 * days when no rotation date is crossed.
 */
export async function recomputeCoreLegality(
  options: RecomputeOptions = {}
): Promise<RecomputeStats> {
  const dryRun = options.dryRun ?? false;
  const verbose = options.verbose ?? false;
  const batchSize = options.batchSize && options.batchSize > 0 ? options.batchSize : 100;
  const now = options.now ?? new Date();
  const shouldReloadCaches = options.reloadCaches ?? true;

  const sets = await prisma.set.findMany({
    select: { setCode: true, type: true, releaseDate: true, prereleaseDate: true },
  });
  const context = buildCoreLegalityContext(sets, now);
  const coreLegalSetCodes = [...context.coreLegalSetCodes].sort();
  console.log(`🛡️  CORE-legal sets (by release date): ${coreLegalSetCodes.join(', ')}`);

  const setsChanged = await recomputeSets(context, { dryRun, verbose });
  console.log(`✅ Sets updated: ${setsChanged}`);

  const cardsChanged = await recomputeCards(context, { dryRun, batchSize });
  console.log(`✅ Cards updated: ${cardsChanged}`);

  const deckStats = await revalidateDecks({ dryRun, verbose, batchSize });
  console.log(`✅ Decks checked: ${deckStats.checked}, updated: ${deckStats.updated}`);

  if (!dryRun && shouldReloadCaches && (cardsChanged > 0 || setsChanged > 0)) {
    await reloadCaches();
  }

  return {
    coreLegalSetCodes,
    setsChanged,
    cardsChanged,
    decksChecked: deckStats.checked,
    decksUpdated: deckStats.updated,
  };
}

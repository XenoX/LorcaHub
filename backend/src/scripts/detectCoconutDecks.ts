#!/usr/bin/env tsx

import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { COCONUT_CARDS, COCONUT_MIN_CARDS, type CoconutDefinition } from '../constants/coconut';
import { getCoconutViolations, getEnglishFullName } from '../services/deck/CoconutValidator';

/**
 * One-shot: finds recent decks that are valid Format Coconut decks and, with --apply,
 * stores the matching Coconut on them (Deck.coconutKey).
 *
 * A deck is a candidate for a Coconut when it contains that Coconut's associated character
 * and passes every Coconut rule (60+ cards, ≤3 inks incl. the Coconut's, singleton except
 * the associated character, no banned card). When several Coconuts match, the one whose
 * character has the most copies wins; a remaining tie is reported and left untouched.
 * Decks that already have a coconutKey are never modified.
 *
 * Usage:
 *   npm run detect:coconut-decks                         # dry run, decks updated since 2026-08-08
 *   npm run detect:coconut-decks -- --since=2026-11-01
 *   npm run detect:coconut-decks:apply                   # saves coconutKey (same as -- --apply)
 */

// Format Coconut announcement: older decks predate the format.
const DEFAULT_SINCE = '2026-08-08';
const BATCH_SIZE = 200;

const args = process.argv.slice(2);
// `npm run detect:coconut-decks --apply` (without `--`) hands unknown flags to npm, which exposes
// them as npm_config_* env vars instead of passing them on: accept both forms.
const npmFlag = (name: string) => {
  const value = process.env[`npm_config_${name}`];
  return value !== undefined && value !== '' && value !== 'false' ? value : undefined;
};
const APPLY = args.includes('--apply') || npmFlag('apply') !== undefined;
const VERBOSE = args.includes('--verbose') || process.env.npm_config_loglevel === 'verbose';
const sinceArg = args.find((a) => a.startsWith('--since='))?.split('=')[1] ?? npmFlag('since') ?? DEFAULT_SINCE;
const SINCE = new Date(`${sinceArg}T00:00:00Z`);
if (Number.isNaN(SINCE.getTime())) {
  console.error(`❌ Invalid --since date: ${sinceArg} (expected YYYY-MM-DD)`);
  process.exit(1);
}

const deckSelect = {
  id: true,
  name: true,
  updatedAt: true,
  coconutKey: true,
  deckCards: {
    select: {
      cardId: true,
      quantity: true,
      isSideboard: true,
      card: {
        select: {
          colors: true,
          translations: {
            where: { language: 'en' },
            select: { language: true, name: true, version: true, fullName: true, subtypes: true },
          },
        },
      },
    },
  },
} satisfies Prisma.DeckSelect;

type ScannedDeck = Prisma.DeckGetPayload<{ select: typeof deckSelect }>;

/** Coconuts the deck is valid for, with the number of copies of their associated character. */
function findValidCoconuts(deck: ScannedDeck): Array<{ coconut: CoconutDefinition; copies: number }> {
  const mainDeck = deck.deckCards.filter((dc) => !dc.isSideboard);
  if (mainDeck.reduce((sum, dc) => sum + dc.quantity, 0) < COCONUT_MIN_CARDS) return [];

  const copiesByName = new Map<string, number>();
  for (const dc of mainDeck) {
    const key = getEnglishFullName(dc.card.translations).toLowerCase();
    copiesByName.set(key, (copiesByName.get(key) ?? 0) + dc.quantity);
  }

  return COCONUT_CARDS.map((coconut) => ({ coconut, copies: copiesByName.get(coconut.characterFullName.toLowerCase()) ?? 0 }))
    .filter(({ copies }) => copies > 0)
    .filter(({ coconut }) => getCoconutViolations(deck.deckCards, coconut.key).length === 0)
    .sort((a, b) => b.copies - a.copies);
}

async function main(): Promise<void> {
  console.log(`🌴 Detecting Format Coconut decks updated since ${sinceArg}${APPLY ? '' : ' (dry run, pass --apply to save)'}\n`);

  const where: Prisma.DeckWhereInput = { updatedAt: { gte: SINCE } };
  const total = await prisma.deck.count({ where });
  console.log(`📚 ${total} recent decks to scan\n`);

  const detected: Array<{ deck: ScannedDeck; key: string; copies: number }> = [];
  const ambiguous: Array<{ deck: ScannedDeck; keys: string[] }> = [];
  const alreadyTagged = { valid: 0, invalid: [] as ScannedDeck[] };
  let cursor: string | undefined;

  for (;;) {
    const batch = await prisma.deck.findMany({
      where,
      select: deckSelect,
      orderBy: { id: 'asc' },
      take: BATCH_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (batch.length === 0) break;
    cursor = batch[batch.length - 1].id;

    for (const deck of batch) {
      if (deck.coconutKey) {
        if (getCoconutViolations(deck.deckCards, deck.coconutKey).length === 0) alreadyTagged.valid++;
        else alreadyTagged.invalid.push(deck);
        continue;
      }
      const matches = findValidCoconuts(deck);
      if (matches.length === 0) continue;
      const best = matches.filter((m) => m.copies === matches[0].copies);
      if (best.length > 1) ambiguous.push({ deck, keys: best.map((m) => m.coconut.key) });
      else detected.push({ deck, key: best[0].coconut.key, copies: best[0].copies });
    }
  }

  const label = (deck: ScannedDeck) => `"${deck.name}" (${deck.id}, updated ${deck.updatedAt.toISOString().slice(0, 10)})`;

  console.log(`✅ ${detected.length} valid Coconut decks detected`);
  for (const { deck, key, copies } of detected) console.log(`   ${label(deck)} → ${key} (${copies}x)`);

  if (ambiguous.length > 0) {
    console.log(`\n⚠️  ${ambiguous.length} decks valid for several Coconuts (left untouched)`);
    for (const { deck, keys } of ambiguous) console.log(`   ${label(deck)} → ${keys.join(' | ')}`);
  }

  console.log(`\n🏷️  Already tagged: ${alreadyTagged.valid} valid, ${alreadyTagged.invalid.length} invalid`);
  if (VERBOSE) {
    for (const deck of alreadyTagged.invalid) {
      const rules = getCoconutViolations(deck.deckCards, deck.coconutKey).map((v) => v.rule);
      console.log(`   ${label(deck)} → ${deck.coconutKey}: ${[...new Set(rules)].join(', ')}`);
    }
  }

  if (APPLY && detected.length > 0) {
    // Raw SQL so Deck.updatedAt (@updatedAt) is not bumped: tagging must not reorder "recent" lists.
    for (const { deck, key } of detected) {
      await prisma.$executeRaw`UPDATE "Deck" SET "coconutKey" = ${key} WHERE "id" = ${deck.id} AND "coconutKey" IS NULL`;
    }
    console.log(`\n💾 coconutKey saved on ${detected.length} decks`);
  }
}

main()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

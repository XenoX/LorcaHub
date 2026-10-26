/**
 * Fix owned copies stored in a finish the card doesn't exist in
 * (e.g. non-foil copies of an Enchanted card, or foil copies of a non-foil-only promo).
 * These copies are invisible in the collection views but inflate the user's totals.
 *
 * Same rule as the collection import (sanitizeFinishQuantities, 'move-or-drop'):
 * - if the existing finish is empty, the copies are moved there;
 * - otherwise they are discarded as duplicates.
 * Wishlist and trade quantities are left untouched.
 *
 * Usage:
 *   npm run fix:finish-quantities -- --dry-run            (report only)
 *   npm run fix:finish-quantities -- --user <userId> -v   (one user, list each card)
 *   npm run fix:finish-quantities                         (apply)
 */
import { prisma } from '../config/database';
import { connectRedis, redisClient } from '../config/redis';
import { CollectionService, sanitizeFinishQuantities } from '../services/collection/CollectionService';

const BATCH_SIZE = 200;

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const verbose = process.argv.includes('-v') || process.argv.includes('--verbose');
  const userArgIndex = process.argv.indexOf('--user');
  const userId = userArgIndex >= 0 ? process.argv[userArgIndex + 1] : undefined;

  const rows = await prisma.userCardCollection.findMany({
    where: {
      ...(userId ? { userId } : {}),
      OR: [
        { quantity: { gt: 0 }, card: { hasNonFoil: false } },
        { foilQuantity: { gt: 0 }, card: { hasFoil: false } },
      ],
    },
    include: {
      card: {
        select: {
          setCode: true,
          number: true,
          variant: true,
          rarity: true,
          hasNonFoil: true,
          hasFoil: true,
          translations: { where: { language: 'en' }, select: { fullName: true } },
        },
      },
    },
  });

  console.log(`${dryRun ? '[DRY RUN] ' : ''}Found ${rows.length} collection rows with copies in a missing finish.`);

  let moved = 0;
  let dropped = 0;
  let removedCopies = 0;
  let deletedRows = 0;
  const changes: Array<{ id: string; quantity: number; foilQuantity: number; delete: boolean }> = [];

  for (const row of rows) {
    const fixed = sanitizeFinishQuantities(row.card, row.quantity, row.foilQuantity, 'move-or-drop');
    const before = row.quantity + row.foilQuantity;
    const after = fixed.quantity + fixed.foilQuantity;
    if (after === before) moved++;
    else dropped++;
    removedCopies += before - after;

    const hasOtherQuantities = row.wishQuantity > 0 || row.wishFoilQuantity > 0 || row.tradeQuantity > 0 || row.tradeFoilQuantity > 0;
    const shouldDelete = after === 0 && !hasOtherQuantities;
    if (shouldDelete) deletedRows++;
    changes.push({ id: row.id, ...fixed, delete: shouldDelete });

    if (verbose) {
      const name = row.card.translations[0]?.fullName ?? '?';
      const ref = `${row.card.setCode}#${row.card.number}${row.card.variant ? '/' + row.card.variant.toUpperCase() : ''}`;
      console.log(`  ${row.userId} ${ref.padEnd(12)} ${row.card.rarity.padEnd(10)} ${name}: ${row.quantity} normal + ${row.foilQuantity} foil -> ${fixed.quantity} normal + ${fixed.foilQuantity} foil`);
    }
  }

  const userIds = [...new Set(rows.map(r => r.userId))];
  console.log(`Rows moved to the existing finish: ${moved}`);
  console.log(`Rows with duplicate copies discarded: ${dropped} (${removedCopies} copies)`);
  console.log(`Rows deleted (nothing left on them): ${deletedRows}`);
  console.log(`Users affected: ${userIds.length}`);

  if (dryRun || changes.length === 0) {
    await prisma.$disconnect();
    return;
  }

  for (let i = 0; i < changes.length; i += BATCH_SIZE) {
    const batch = changes.slice(i, i + BATCH_SIZE);
    await prisma.$transaction(batch.map(change => change.delete
      ? prisma.userCardCollection.delete({ where: { id: change.id } })
      : prisma.userCardCollection.update({
          where: { id: change.id },
          data: { quantity: change.quantity, foilQuantity: change.foilQuantity },
        })));
  }

  // Collection stats are cached per user: drop them so totals are recomputed
  await connectRedis();
  await CollectionService.invalidateStatsCacheForUsers(userIds);
  await redisClient.quit();

  console.log('Done.');
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});

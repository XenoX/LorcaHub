#!/usr/bin/env tsx

import { prisma } from '../config/database';
import { redisClient } from '../config/redis';
import { recomputeCoreLegality } from '../services/core/CoreRotationService';

/**
 * CLI wrapper around {@link recomputeCoreLegality}. The recompute logic lives in
 * CoreRotationService so the in-app daily scheduler can share it; this script only parses
 * flags, prints headers and owns the process/connection lifecycle.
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

async function main(): Promise<void> {
  console.log('🔄 Recomputing CORE legality (date-based rotation guard)...\n');
  if (DRY_RUN) console.log('⚠️  DRY RUN MODE - No changes will be made\n');
  console.log(`📦 Batch size: ${parseBatchSize()}\n`);

  try {
    await recomputeCoreLegality({
      dryRun: DRY_RUN,
      verbose: VERBOSE,
      batchSize: parseBatchSize(),
    });

    if (DRY_RUN) {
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

import cron from 'node-cron';
import { recomputeCoreLegality } from '../services/core/CoreRotationService';

/**
 * In-app CORE rotation scheduler.
 *
 * CORE legality is materialized on the `Card`/`Set` rows and only changes when the recompute
 * runs. Lorcana rotations are date-triggered (a block leaves CORE the day the first set of the
 * newest block releases), so a daily recompute keeps the site correct with zero manual steps —
 * the day a rotation date is crossed, the oldest block is rotated out automatically.
 *
 * The job is idempotent: on days with no rotation it computes an empty diff and writes nothing.
 */

/** Daily at 04:00 server time. */
const DAILY_SCHEDULE = '0 4 * * *';

async function runRecompute(trigger: string): Promise<void> {
  try {
    console.log(`🔄 [core-rotation] Recompute triggered (${trigger})...`);
    const stats = await recomputeCoreLegality();
    console.log(
      `✅ [core-rotation] Done: ${stats.setsChanged} set(s), ${stats.cardsChanged} card(s), ` +
        `${stats.decksUpdated}/${stats.decksChecked} deck(s) updated. ` +
        `Legal sets: ${stats.coreLegalSetCodes.join(', ')}`
    );
  } catch (error) {
    // Never let a scheduler failure crash the server — just log it.
    console.error('❌ [core-rotation] Recompute failed:', error);
  }
}

/**
 * Registers the daily recompute and runs one pass shortly after startup so a rotation date
 * crossed while the server was down self-heals on the next boot.
 */
export function startCoreRotationScheduler(): void {
  cron.schedule(DAILY_SCHEDULE, () => {
    void runRecompute('daily 04:00');
  });
  console.log(`🗓️  CORE rotation scheduler registered (${DAILY_SCHEDULE})`);

  // Boot pass, deferred so it never blocks server startup.
  setTimeout(() => {
    void runRecompute('startup');
  }, 10_000);
}

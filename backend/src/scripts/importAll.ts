import { exec } from 'child_process';

// Custom exec with larger buffer (100MB) to handle verbose import logs
function execAsync(command: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    exec(command, { maxBuffer: 100 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject({ ...error, stdout, stderr });
      } else {
        resolve({ stdout, stderr });
      }
    });
  });
}

/**
 * Format timestamp for logs
 */
function getTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Log with timestamp
 */
function log(message: string) {
  console.log(`[${getTimestamp()}] ${message}`);
}

/**
 * Log error with timestamp
 */
function logError(message: string, error?: any) {
  console.error(`[${getTimestamp()}] ❌ ${message}`);
  if (error) {
    console.error(error);
  }
}

/**
 * Execute a script and log its output
 */
async function executeScript(scriptName: string, npmCommand: string): Promise<{ success: boolean; duration: number }> {
  const startTime = Date.now();
  log(`🚀 Starting ${scriptName}...`);
  log(`📦 Command: npm run ${npmCommand}`);

  try {
    const { stdout, stderr } = await execAsync(`npm run ${npmCommand}`);

    // Log script output
    if (stdout) {
      console.log(stdout);
    }

    if (stderr && stderr.trim()) {
      console.error(stderr);
    }

    const duration = (Date.now() - startTime) / 1000;
    log(`✅ ${scriptName} completed successfully in ${duration.toFixed(2)}s`);

    return { success: true, duration };
  } catch (error: any) {
    const duration = (Date.now() - startTime) / 1000;
    logError(`${scriptName} failed after ${duration.toFixed(2)}s`, error);

    return { success: false, duration };
  }
}

/**
 * Main import function
 */
async function importAll() {
  const overallStartTime = Date.now();

  log('═══════════════════════════════════════════════════════════════');
  log('🌙 LORCAHUB - NIGHTLY DATA IMPORT');
  log('═══════════════════════════════════════════════════════════════');
  log('');
  log('📋 This script will import:');
  log('   1. Sets and their translations (EN, FR, DE, IT)');
  log('   2. Cards and their translations (EN, FR, DE, IT)');
  log('   3. Abilities and Subtypes (derived from imported card translations)');
  log('   4. Official decks from lorcanajson.org');
  log('   5. CardMarket prices (EN, FR, DE, IT)');
  log('');
  log('🔄 Import mode: UPSERT (update if exists, insert if not)');
  log('');
  log('═══════════════════════════════════════════════════════════════');
  log('');

  const results: Array<{ name: string; success: boolean; duration: number }> = [];

  // Step 1: Import sets and cards (must run BEFORE abilities/subtypes which derives translations from CardTranslation)
  log('');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('📚 STEP 1/5: Importing Sets & Cards');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('');
  log('This step will:');
  log('  • Fetch all sets from lorcanajson.org API');
  log('  • Upsert sets with translations (EN, FR, DE, IT)');
  log('  • Fetch all cards from lorcanajson.org API');
  log('  • Upsert cards with all their data');
  log('  • Upsert card translations (EN, FR, DE, IT)');
  log('');

  const cardsResult = await executeScript('Cards & Sets Import', 'import:cards');
  results.push({ name: 'Cards & Sets Import', ...cardsResult });

  // Step 2: Import abilities and subtypes (derives translations from CardTranslation rows)
  log('');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('🔧 STEP 2/5: Importing Abilities & Subtypes');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('');
  log('This step will:');
  log('  • Read CardTranslation.subtypes and .keywordAbilities from DB (per language)');
  log('  • Use intra-card matching to derive correct translations');
  log('  • Upsert subtypes with translations (EN, FR, DE, IT)');
  log('  • Upsert abilities with translations (EN, FR, DE, IT)');
  log('');

  const abilitiesSubtypesResult = await executeScript('Abilities & Subtypes Import', 'import:abilities-subtypes');
  results.push({ name: 'Abilities & Subtypes Import', ...abilitiesSubtypesResult });

  // Step 3: Import official decks
  log('');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('🎴 STEP 3/5: Importing Official Decks');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('');
  log('This step will:');
  log('  • Download official decks from lorcanajson.org');
  log('  • Upsert decks (update existing, create new)');
  log('  • Replace deck cards with latest data');
  log('  • Validate deck format and card counts');
  log('');

  const decksResult = await executeScript('Official Decks Import', 'import:decks');
  results.push({ name: 'Official Decks Import', ...decksResult });

  // Step 4: Import CardMarket prices
  log('');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('💰 STEP 4/5: Importing CardMarket Prices (JSON)');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  log('');
  log('This step will:');
  log('  • Download CardMarket catalog (product names)');
  log('  • Download CardMarket price guide (latest prices)');
  log('  • Match prices with cards by productId');
  log('  • Upsert prices for all languages (EN, FR, DE, IT)');
  log('  • Fast import (~1 minute vs 1.7 hours with scraping)');
  log('');

  const cardMarketResult = await executeScript('CardMarket Prices Import', 'import:cardmarket-prices');
  results.push({ name: 'CardMarket Prices Import', ...cardMarketResult });

  // Summary
  const overallDuration = (Date.now() - overallStartTime) / 1000;

  log('');
  log('═══════════════════════════════════════════════════════════════');
  log('📊 IMPORT SUMMARY');
  log('═══════════════════════════════════════════════════════════════');
  log('');

  results.forEach((result) => {
    const status = result.success ? '✅ SUCCESS' : '❌ FAILED';
    const duration = result.duration.toFixed(2);
    log(`  ${status} - ${result.name} (${duration}s)`);
  });

  log('');
  log(`⏱️  Total execution time: ${overallDuration.toFixed(2)}s`);

  const allSuccess = results.every(r => r.success);

  if (allSuccess) {
    log('✅ All imports completed successfully!');
  } else {
    const failedCount = results.filter(r => !r.success).length;
    logError(`${failedCount} import(s) failed. Please check the logs above.`);
  }

  log('');
  log('═══════════════════════════════════════════════════════════════');
  log('🌙 NIGHTLY IMPORT COMPLETED');
  log('═══════════════════════════════════════════════════════════════');

  // Exit with error code if any import failed
  if (!allSuccess) {
    process.exit(1);
  }
}

// Run the import
importAll().catch((error) => {
  logError('Fatal error during import:', error);
  process.exit(1);
});

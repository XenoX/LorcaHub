"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
/**
 * Format timestamp for logs
 */
function getTimestamp() {
    return new Date().toISOString();
}
/**
 * Log with timestamp
 */
function log(message) {
    console.log(`[${getTimestamp()}] ${message}`);
}
/**
 * Log error with timestamp
 */
function logError(message, error) {
    console.error(`[${getTimestamp()}] ❌ ${message}`);
    if (error) {
        console.error(error);
    }
}
/**
 * Execute a script and log its output
 */
async function executeScript(scriptName, npmCommand) {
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
    }
    catch (error) {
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
    log('   3. Official decks from lorcanajson.org');
    log('');
    log('🔄 Import mode: UPSERT (update if exists, insert if not)');
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('');
    const results = [];
    // Step 1: Import sets and cards
    log('');
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    log('📚 STEP 1/2: Importing Sets & Cards');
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
    // Step 2: Import official decks
    log('');
    log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    log('🎴 STEP 2/2: Importing Official Decks');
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
    }
    else {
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
//# sourceMappingURL=importAll.js.map
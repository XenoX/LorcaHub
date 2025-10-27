"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const https_1 = __importDefault(require("https"));
const http_1 = __importDefault(require("http"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const util_1 = require("util");
const child_process_1 = require("child_process");
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
const DECKS_ZIP_URL = 'https://lorcanajson.org/files/current/en/decks/allDecks.zip';
const TEMP_DIR = '/tmp/lorcahub-decks';
const ZIP_FILE = path_1.default.join(TEMP_DIR, 'allDecks.zip');
/**
 * Download a file from URL
 */
async function downloadFile(url, destination) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https_1.default : http_1.default;
        const file = fs_1.default.createWriteStream(destination);
        protocol.get(url, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirect
                if (response.headers.location) {
                    file.close();
                    fs_1.default.unlinkSync(destination);
                    return downloadFile(response.headers.location, destination).then(resolve).catch(reject);
                }
            }
            if (response.statusCode !== 200) {
                file.close();
                fs_1.default.unlinkSync(destination);
                return reject(new Error(`Failed to download: ${response.statusCode}`));
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            file.close();
            fs_1.default.unlinkSync(destination);
            reject(err);
        });
    });
}
/**
 * Create or get the LorcaHub system user
 */
async function getOrCreateLorcaHubUser() {
    let user = await database_1.prisma.user.findFirst({
        where: { username: 'LorcaHub' },
    });
    if (!user) {
        console.log('Creating LorcaHub system user...');
        user = await database_1.prisma.user.create({
            data: {
                username: 'LorcaHub',
                email: 'noreply@lorcahub.com',
                preferredLanguage: 'en',
            },
        });
        console.log(`✅ Created LorcaHub user with ID: ${user.id}`);
    }
    else {
        console.log(`✅ Found existing LorcaHub user with ID: ${user.id}`);
    }
    return user.id;
}
/**
 * Get existing deck by name and user
 */
async function getExistingDeck(userId, name) {
    return await database_1.prisma.deck.findFirst({
        where: {
            userId,
            name,
        },
    });
}
/**
 * Import a single deck
 */
async function importDeck(userId, deckData) {
    // Determine deck name (rename Starter Decks to SX format)
    let deckName = deckData.name;
    // If it has a deckGroup starting with "S" (e.g., "S1", "S2"), it's a Starter Deck
    if (deckData.deckGroup?.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
    }
    console.log(`📦 Importing deck: ${deckName}`);
    // Sort colors to match canonical order
    const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
    const sortedColors = deckData.colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
    // Check if deck already exists
    const existingDeck = await getExistingDeck(userId, deckName);
    const action = existingDeck ? 'updated' : 'created';
    // Determine format based on card IDs (we'll calculate this after adding cards)
    const format = 'INFINITY'; // Default to INFINITY, will be recalculated
    // Upsert the deck
    const deck = existingDeck
        ? await database_1.prisma.deck.update({
            where: { id: existingDeck.id },
            data: {
                format,
                colors: sortedColors,
                archetypes: [deckData.type],
                isValid: false,
                isPublic: true,
                isOfficial: true,
            },
        })
        : await database_1.prisma.deck.create({
            data: {
                userId,
                name: deckName,
                format,
                colors: sortedColors,
                archetypes: [deckData.type],
                isValid: false,
                isPublic: true,
                isOfficial: true,
            },
        });
    // If updating, delete existing cards first
    if (existingDeck) {
        await database_1.prisma.deckCard.deleteMany({
            where: { deckId: deck.id },
        });
    }
    // Add cards to the deck
    let cardsAdded = 0;
    for (const cardData of deckData.cards) {
        try {
            // Find card by globalId
            const card = await database_1.prisma.card.findUnique({
                where: { globalId: cardData.id },
            });
            if (!card) {
                console.warn(`⚠️  Card with globalId ${cardData.id} not found in database, skipping...`);
                continue;
            }
            // Add card to deck
            await database_1.prisma.deckCard.create({
                data: {
                    deckId: deck.id,
                    cardId: card.id,
                    quantity: cardData.amount,
                },
            });
            cardsAdded++;
        }
        catch (error) {
            console.error(`❌ Error adding card ${cardData.id} to deck:`, error);
        }
    }
    // Recalculate deck format and validity
    const updatedDeck = await database_1.prisma.deck.findUnique({
        where: { id: deck.id },
        include: {
            deckCards: {
                include: {
                    card: true,
                },
            },
        },
    });
    if (updatedDeck) {
        // Calculate format based on cards
        const hasNonCoreCard = updatedDeck.deckCards.some(dc => !dc.card.coreAllowed);
        const newFormat = hasNonCoreCard ? 'INFINITY' : 'CORE';
        // Simple validation: deck must have exactly 60 cards
        const totalCards = updatedDeck.deckCards.reduce((sum, dc) => sum + dc.quantity, 0);
        const isValid = totalCards === 60;
        await database_1.prisma.deck.update({
            where: { id: deck.id },
            data: {
                format: newFormat,
                isValid,
            },
        });
        const actionText = action === 'created' ? 'Imported' : 'Updated';
        console.log(`✅ ${actionText} "${deckName}" with ${cardsAdded} different cards (${totalCards} total cards) - ${newFormat} - ${isValid ? 'Valid' : 'Invalid'}`);
    }
    return action;
}
/**
 * Main import function
 */
async function main() {
    console.log('🚀 Starting official decks import...\n');
    // Create temp directory
    if (!fs_1.default.existsSync(TEMP_DIR)) {
        fs_1.default.mkdirSync(TEMP_DIR, { recursive: true });
    }
    try {
        // Step 1: Download the ZIP file
        console.log(`📥 Downloading decks from ${DECKS_ZIP_URL}...`);
        await downloadFile(DECKS_ZIP_URL, ZIP_FILE);
        console.log('✅ Download complete\n');
        // Step 2: Extract the ZIP file
        console.log('📦 Extracting decks...');
        await execAsync(`unzip -o "${ZIP_FILE}" -d "${TEMP_DIR}"`);
        console.log('✅ Extraction complete\n');
        // Step 3: Get or create LorcaHub user
        const lorcaHubUserId = await getOrCreateLorcaHubUser();
        console.log('');
        // Step 4: Read all deck files
        const files = fs_1.default.readdirSync(TEMP_DIR).filter(f => f.endsWith('.json'));
        console.log(`📚 Found ${files.length} deck files\n`);
        // Step 5: Import each deck
        let created = 0;
        let updated = 0;
        let failed = 0;
        for (const file of files) {
            try {
                const filePath = path_1.default.join(TEMP_DIR, file);
                const content = fs_1.default.readFileSync(filePath, 'utf-8');
                const deckData = JSON.parse(content);
                const action = await importDeck(lorcaHubUserId, deckData);
                if (action === 'created') {
                    created++;
                }
                else {
                    updated++;
                }
            }
            catch (error) {
                console.error(`❌ Error importing ${file}:`, error);
                failed++;
            }
        }
        // Summary
        console.log('\n' + '='.repeat(50));
        console.log('📊 Import Summary:');
        console.log(`   ✅ Created: ${created}`);
        console.log(`   🔄 Updated: ${updated}`);
        console.log(`   ❌ Failed: ${failed}`);
        console.log(`   📚 Total: ${files.length}`);
        console.log('='.repeat(50));
        // Clear Redis cache to ensure fresh data is served
        console.log('\n🗑️  Clearing Redis cache...');
        await redis_1.redisClient.flushAll();
        console.log('✅ Redis cache cleared');
    }
    catch (error) {
        console.error('❌ Error during import:', error);
        process.exit(1);
    }
    finally {
        // Cleanup
        console.log('\n🧹 Cleaning up temporary files...');
        if (fs_1.default.existsSync(TEMP_DIR)) {
            fs_1.default.rmSync(TEMP_DIR, { recursive: true, force: true });
        }
        console.log('✅ Cleanup complete');
        // Disconnect from database
        await database_1.prisma.$disconnect();
        await redis_1.redisClient.quit();
    }
}
// Run the script
main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
//# sourceMappingURL=importOfficialDecks.js.map
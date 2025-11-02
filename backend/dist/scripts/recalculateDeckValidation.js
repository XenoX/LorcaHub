#!/usr/bin/env tsx
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const DeckValidator_1 = require("../services/deck/DeckValidator");
/**
 * Recalculates deck validation for all decks in the database
 * This is useful after fixing card import logic that affects format legality
 */
async function recalculateDeckValidation() {
    console.log('🔄 Starting deck validation recalculation...\n');
    try {
        // Get all decks with their cards and translations
        const decks = await database_1.prisma.deck.findMany({
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                            },
                        },
                    },
                },
            },
        });
        console.log(`📚 Found ${decks.length} decks to recalculate\n`);
        let updatedCount = 0;
        let unchangedCount = 0;
        for (const deck of decks) {
            const oldIsValid = deck.isValid;
            // Calculate new validation status
            const newIsValid = DeckValidator_1.DeckValidator.validateDeck(deck);
            // Update if changed
            if (oldIsValid !== newIsValid) {
                await database_1.prisma.deck.update({
                    where: { id: deck.id },
                    data: { isValid: newIsValid },
                });
                console.log(`✅ Updated deck "${deck.name}" (${deck.id}): ${oldIsValid} → ${newIsValid}`);
                updatedCount++;
            }
            else {
                unchangedCount++;
            }
        }
        console.log('\n' + '='.repeat(50));
        console.log('📊 Recalculation Summary:');
        console.log(`   ✅ Updated: ${updatedCount}`);
        console.log(`   ➖ Unchanged: ${unchangedCount}`);
        console.log(`   📚 Total: ${decks.length}`);
        console.log('='.repeat(50));
    }
    catch (error) {
        console.error('❌ Error during recalculation:', error);
        process.exit(1);
    }
    finally {
        await database_1.prisma.$disconnect();
    }
}
// Run the script
recalculateDeckValidation().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
//# sourceMappingURL=recalculateDeckValidation.js.map
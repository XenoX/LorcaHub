"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
/**
 * Cleans cards that were incorrectly created with empty variant when they should have had a variant.
 *
 * Problem: Cards with variant '' in set 1, numbers 1-7, are actually promo cards that overwrote
 * the real regular cards. For example:
 * - Card 1 '' should be "Ariel - On Human Legs" (globalId ~1)
 * - Card 1 '' is actually "Mickey Mouse - Brave Little Tailor" (globalId 659, which is a promo)
 *
 * Solution: Delete cards with variant '' that have promo globalIds (>= 659)
 */
async function cleanWrongVariantCards() {
    console.log('🔍 Searching for cards with wrong variants...\n');
    // Find cards in set 1 with variant '' that have promo globalIds
    // Promo cards typically have higher globalIds (659+)
    const wrongCards = await database_1.prisma.card.findMany({
        where: {
            setCode: '1',
            number: { lte: 7 },
            variant: '',
            globalId: { gte: 659 }, // Promo globalIds start at 659
        },
        include: {
            translations: {
                where: { language: 'en' },
            },
        },
    });
    console.log(`Found ${wrongCards.length} cards with wrong variants:\n`);
    for (const card of wrongCards) {
        const translation = card.translations[0];
        console.log(`  - Set ${card.setCode} #${card.number} variant "${card.variant}": ${translation?.fullName} (globalId ${card.globalId})`);
    }
    if (wrongCards.length === 0) {
        console.log('✅ No cards with wrong variants found!');
        return;
    }
    console.log('\n⚠️  These cards will be deleted (they are promo cards incorrectly saved with empty variant).\n');
    // Delete these cards
    let deletedCount = 0;
    for (const card of wrongCards) {
        // First migrate any deck references or collection references to avoid constraint errors
        // Check if there are any references
        const deckReferences = await database_1.prisma.deckCard.count({
            where: { cardId: card.id },
        });
        const collectionReferences = await database_1.prisma.userCardCollection.count({
            where: { cardId: card.id },
        });
        if (deckReferences > 0 || collectionReferences > 0) {
            console.log(`  ⚠️  Card ${card.setCode} #${card.number} has ${deckReferences} deck references and ${collectionReferences} collection references.`);
            console.log(`      Skipping deletion to avoid data loss. Please manually handle this card.`);
            continue;
        }
        // Delete the card (cascade will handle translations)
        await database_1.prisma.card.delete({
            where: { id: card.id },
        });
        deletedCount++;
        console.log(`  ✅ Deleted card ${card.setCode} #${card.number} "${card.translations[0]?.fullName}"`);
    }
    console.log(`\n✅ Cleaned ${deletedCount} cards with wrong variants`);
    console.log('⚠️  Run the merged import again to recreate the correct cards.');
}
cleanWrongVariantCards()
    .then(() => {
    console.log('\n✅ Done!');
    process.exit(0);
})
    .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
});
//# sourceMappingURL=cleanWrongVariantCards.js.map
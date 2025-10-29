#!/usr/bin/env tsx
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanDuplicateCards = cleanDuplicateCards;
const client_1 = require("@prisma/client");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
    ? '.env.production'
    : process.env.NODE_ENV === 'staging'
        ? '.env.staging'
        : '.env';
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), envFile) });
const prisma = new client_1.PrismaClient({
    log: ['error'],
});
async function cleanDuplicateCards() {
    console.log('🔍 Searching for duplicate cards...\n');
    // Find all duplicate combinations (setCode, number, variant)
    const duplicates = await prisma.$queryRaw `
    SELECT "setCode", number, variant, COUNT(*) as count
    FROM "Card"
    GROUP BY "setCode", number, variant
    HAVING COUNT(*) > 1
    ORDER BY count DESC, "setCode", number
  `;
    console.log(`Found ${duplicates.length} duplicate card combinations:\n`);
    let totalDeleted = 0;
    for (const dup of duplicates) {
        const count = Number(dup.count);
        console.log(`📋 ${dup.setCode} #${dup.number} variant=${dup.variant || 'null'}: ${count} duplicates`);
        // Get all cards for this combination
        const cards = await prisma.card.findMany({
            where: {
                setCode: dup.setCode,
                number: dup.number,
                variant: dup.variant,
            },
            orderBy: {
                createdAt: 'desc', // Keep the most recent one
            },
        });
        if (cards.length <= 1) {
            console.log('  ⚠️  No duplicates found (race condition?), skipping...\n');
            continue;
        }
        // Keep the first one (most recent), delete the rest
        const toKeep = cards[0];
        const toDelete = cards.slice(1);
        console.log(`  ✅ Keeping: ${toKeep.id} (created: ${toKeep.createdAt.toISOString()})`);
        for (const card of toDelete) {
            console.log(`  ❌ Deleting: ${card.id} (created: ${card.createdAt.toISOString()})`);
            // First, migrate any deck references to the card we're keeping
            const deckReferences = await prisma.deckCard.findMany({
                where: { cardId: card.id },
            });
            if (deckReferences.length > 0) {
                console.log(`    📦 Migrating ${deckReferences.length} deck references...`);
                for (const deckRef of deckReferences) {
                    // Check if this deck already has a reference to the card we're keeping
                    const existing = await prisma.deckCard.findUnique({
                        where: {
                            deckId_cardId_isSideboard: {
                                deckId: deckRef.deckId,
                                cardId: toKeep.id,
                                isSideboard: deckRef.isSideboard,
                            },
                        },
                    });
                    if (existing) {
                        // Merge quantities
                        await prisma.deckCard.update({
                            where: { id: existing.id },
                            data: {
                                quantity: existing.quantity + deckRef.quantity,
                            },
                        });
                        console.log(`    ✅ Merged quantities for deck ${deckRef.deckId}`);
                        // Delete the old reference
                        await prisma.deckCard.delete({
                            where: { id: deckRef.id },
                        });
                    }
                    else {
                        // Update reference to point to the card we're keeping
                        await prisma.deckCard.update({
                            where: { id: deckRef.id },
                            data: {
                                cardId: toKeep.id,
                            },
                        });
                        console.log(`    ✅ Updated deck ${deckRef.deckId} reference`);
                    }
                }
            }
            // Also migrate user collection references
            const collectionReferences = await prisma.userCardCollection.findMany({
                where: { cardId: card.id },
            });
            if (collectionReferences.length > 0) {
                console.log(`    👤 Migrating ${collectionReferences.length} collection references...`);
                for (const collRef of collectionReferences) {
                    // Check if this user already has the card we're keeping
                    const existing = await prisma.userCardCollection.findUnique({
                        where: {
                            userId_cardId: {
                                userId: collRef.userId,
                                cardId: toKeep.id,
                            },
                        },
                    });
                    if (existing) {
                        // Merge quantities
                        await prisma.userCardCollection.update({
                            where: { id: existing.id },
                            data: {
                                quantity: existing.quantity + collRef.quantity,
                                foilQuantity: existing.foilQuantity + collRef.foilQuantity,
                            },
                        });
                        console.log(`    ✅ Merged collection for user ${collRef.userId}`);
                        // Delete the old reference
                        await prisma.userCardCollection.delete({
                            where: { id: collRef.id },
                        });
                    }
                    else {
                        // Update reference to point to the card we're keeping
                        await prisma.userCardCollection.update({
                            where: { id: collRef.id },
                            data: {
                                cardId: toKeep.id,
                            },
                        });
                        console.log(`    ✅ Updated collection for user ${collRef.userId}`);
                    }
                }
            }
            // Now delete the card (cascade will delete translations)
            await prisma.card.delete({
                where: { id: card.id },
            });
            totalDeleted++;
        }
        console.log('');
    }
    console.log(`\n✅ Cleanup complete! Deleted ${totalDeleted} duplicate cards.`);
}
async function main() {
    try {
        await cleanDuplicateCards();
    }
    catch (error) {
        console.error('❌ Error during cleanup:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
if (require.main === module) {
    main();
}
//# sourceMappingURL=cleanDuplicateCards.js.map
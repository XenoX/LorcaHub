#!/usr/bin/env tsx
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
async function verifyImport() {
    console.log('🔍 Verifying import results...\n');
    // 1. Check for gateway sets
    console.log('1️⃣ Checking for gateway sets...');
    const gatewaySets = await database_1.prisma.set.findMany({
        where: {
            setCode: {
                startsWith: 'gateway',
                mode: 'insensitive',
            },
        },
    });
    console.log(`   Found ${gatewaySets.length} gateway sets (expected: 0)`);
    if (gatewaySets.length > 0) {
        console.log('   ⚠️  Gateway sets found:', gatewaySets.map(s => s.setCode));
    }
    else {
        console.log('   ✅ No gateway sets found');
    }
    // 2. Check total card count
    console.log('\n2️⃣ Checking total card count...');
    const totalCards = await database_1.prisma.card.count();
    console.log(`   Total cards in database: ${totalCards}`);
    // 3. Check TFC cards in set 1 (first 7 cards)
    console.log('\n3️⃣ Checking TFC cards in set 1 (first 7 cards)...');
    const set1Cards = await database_1.prisma.card.findMany({
        where: {
            setCode: '1',
            number: {
                lte: 7,
            },
        },
        include: {
            translations: {
                where: { language: 'en' },
            },
        },
        orderBy: [
            { number: 'asc' },
            { variant: 'asc' },
        ],
    });
    console.log(`   Found ${set1Cards.length} cards in set 1, numbers 1-7:\n`);
    for (const card of set1Cards) {
        const translation = card.translations[0];
        console.log(`   - Set ${card.setCode} #${card.number} variant "${card.variant}": ${translation?.fullName || 'NO NAME'} (globalId ${card.globalId})`);
    }
    // 4. Check for cards without variants (should all have empty string, not null)
    console.log('\n4️⃣ Checking for cards with null variants (should be none)...');
    const cardsWithNullVariant = await database_1.prisma.card.count({
        where: {
            variant: null,
        },
    });
    console.log(`   Found ${cardsWithNullVariant} cards with null variant (expected: 0)`);
    if (cardsWithNullVariant > 0) {
        console.log('   ⚠️  Cards with null variant found');
    }
    else {
        console.log('   ✅ No cards with null variant');
    }
    // 5. Check set count
    console.log('\n5️⃣ Checking set count...');
    const totalSets = await database_1.prisma.set.count();
    console.log(`   Total sets in database: ${totalSets}`);
    console.log('\n✅ Verification complete!');
}
verifyImport()
    .then(() => {
    process.exit(0);
})
    .catch((error) => {
    console.error('❌ Verification failed:', error);
    process.exit(1);
});
//# sourceMappingURL=verifyImport.js.map
#!/usr/bin/env tsx
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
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
async function cleanQuestReprints() {
    try {
        console.log('🧹 Cleaning Quest reprints (non-SPECIAL cards)...');
        // Find all Quest cards that are not SPECIAL rarity
        const questReprints = await prisma.card.findMany({
            where: {
                setCode: {
                    startsWith: 'Q',
                },
                rarity: {
                    not: 'SPECIAL',
                },
            },
            include: {
                translations: {
                    where: { language: 'en' },
                },
            },
        });
        console.log(`Found ${questReprints.length} Quest reprints to delete`);
        if (questReprints.length === 0) {
            console.log('✅ No Quest reprints to clean');
            return;
        }
        const cardIds = questReprints.map((c) => c.id);
        // Delete DeckCards first (foreign key constraint)
        const deleteDeckCards = await prisma.deckCard.deleteMany({
            where: {
                cardId: {
                    in: cardIds,
                },
            },
        });
        console.log(`🗑️  Deleted ${deleteDeckCards.count} deck card entries`);
        // Delete UserCardCollection entries (foreign key constraint)
        const deleteCollectionCards = await prisma.userCardCollection.deleteMany({
            where: {
                cardId: {
                    in: cardIds,
                },
            },
        });
        console.log(`🗑️  Deleted ${deleteCollectionCards.count} collection card entries`);
        // Delete CardMarketPrices (foreign key constraint)
        const deleteCardMarketPrices = await prisma.cardMarketPrice.deleteMany({
            where: {
                cardId: {
                    in: cardIds,
                },
            },
        });
        console.log(`🗑️  Deleted ${deleteCardMarketPrices.count} card market prices`);
        // Delete translations
        const deleteTranslations = await prisma.cardTranslation.deleteMany({
            where: {
                cardId: {
                    in: cardIds,
                },
            },
        });
        console.log(`🗑️  Deleted ${deleteTranslations.count} translations`);
        // Delete cards
        const deleteCards = await prisma.card.deleteMany({
            where: {
                id: {
                    in: cardIds,
                },
            },
        });
        console.log(`🗑️  Deleted ${deleteCards.count} Quest reprint cards`);
        console.log('✅ Quest reprints cleaned successfully!');
    }
    catch (error) {
        console.error('❌ Error cleaning Quest reprints:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
cleanQuestReprints();
//# sourceMappingURL=cleanQuestReprints.js.map
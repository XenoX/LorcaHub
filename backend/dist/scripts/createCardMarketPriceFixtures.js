"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
// ⚠️ SECURITY CHECK: Prevent fixtures creation in production
if (process.env.NODE_ENV === 'production') {
    console.error('');
    console.error('❌ ERROR: This script cannot be run in production mode!');
    console.error('');
    console.error('🔒 Security Protection:');
    console.error('   This script creates test data and should NEVER run in production.');
    console.error('');
    console.error(`📊 Current environment: ${process.env.NODE_ENV}`);
    console.error('');
    process.exit(1);
}
const prisma = new client_1.PrismaClient();
/**
 * Génère des prix réalistes basés sur la rareté de la carte
 */
function generatePricesForRarity(rarity) {
    let basePrice;
    let variationFactor;
    switch (rarity) {
        case 'COMMON':
            basePrice = 0.05;
            variationFactor = 0.1;
            break;
        case 'UNCOMMON':
            basePrice = 0.15;
            variationFactor = 0.2;
            break;
        case 'RARE':
            basePrice = 0.50;
            variationFactor = 0.5;
            break;
        case 'SUPER_RARE':
            basePrice = 2.00;
            variationFactor = 2.0;
            break;
        case 'LEGENDARY':
            basePrice = 5.00;
            variationFactor = 5.0;
            break;
        case 'ENCHANTED':
            basePrice = 20.00;
            variationFactor = 20.0;
            break;
        default:
            basePrice = 0.10;
            variationFactor = 0.2;
    }
    // Ajouter un facteur aléatoire pour la variété
    const randomFactor = 0.5 + Math.random() * 1.5; // Entre 0.5x et 2x
    const actualBasePrice = basePrice * randomFactor;
    // Générer les différents types de prix
    const low = Math.max(0.02, actualBasePrice * (0.7 + Math.random() * 0.2)); // 70-90% du prix de base
    const avg = actualBasePrice;
    const trend = actualBasePrice * (0.95 + Math.random() * 0.1); // 95-105% du prix de base
    const lowExPlus = low * 1.2; // 20% plus cher que low
    const sell = avg * 1.1; // 10% plus cher que avg
    // Prix foil (2-3x plus cher pour les cartes qui peuvent être foil)
    const foilMultiplier = 2 + Math.random(); // 2-3x
    const lowFoil = rarity !== 'COMMON' ? low * foilMultiplier : null;
    const trendFoil = rarity !== 'COMMON' ? trend * foilMultiplier : null;
    return {
        low: parseFloat(low.toFixed(2)),
        avg: parseFloat(avg.toFixed(2)),
        trend: parseFloat(trend.toFixed(2)),
        lowExPlus: parseFloat(lowExPlus.toFixed(2)),
        sell: parseFloat(sell.toFixed(2)),
        lowFoil: lowFoil ? parseFloat(lowFoil.toFixed(2)) : null,
        trendFoil: trendFoil ? parseFloat(trendFoil.toFixed(2)) : null,
    };
}
/**
 * Script de création de fixtures pour les prix CardMarket
 *
 * Génère des prix réalistes pour toutes les cartes ayant une URL CardMarket
 * Les prix sont basés sur la rareté de la carte
 */
async function main() {
    try {
        console.log('🎲 Creating CardMarket price fixtures...\n');
        // Récupérer toutes les cartes avec une URL CardMarket
        const cards = await prisma.card.findMany({
            where: {
                cardMarketUrl: {
                    not: null
                }
            },
            select: {
                id: true,
                rarity: true,
                translations: {
                    where: {
                        language: 'en'
                    },
                    select: {
                        fullName: true
                    }
                }
            }
        });
        console.log(`Found ${cards.length} cards with CardMarket URLs\n`);
        let createdCount = 0;
        let skippedCount = 0;
        for (const card of cards) {
            try {
                // Vérifier si les prix existent déjà
                const existingPrice = await prisma.cardMarketPrice.findUnique({
                    where: {
                        cardId_language: {
                            cardId: card.id,
                            language: 'en'
                        }
                    }
                });
                if (existingPrice) {
                    skippedCount++;
                    continue;
                }
                // Générer des prix réalistes
                const prices = generatePricesForRarity(card.rarity);
                // Créer l'entrée de prix
                await prisma.cardMarketPrice.create({
                    data: {
                        cardId: card.id,
                        language: 'en',
                        productId: 0, // ProductId non utilisé avec les fixtures
                        ...prices,
                        lastUpdated: new Date()
                    }
                });
                createdCount++;
                if (createdCount % 100 === 0) {
                    console.log(`✓ Created ${createdCount} price entries...`);
                }
            }
            catch (error) {
                console.error(`✗ Error creating price for card ${card.id}:`, error);
            }
        }
        console.log('\n' + '='.repeat(50));
        console.log('📊 Fixtures Summary:');
        console.log(`  Total cards: ${cards.length}`);
        console.log(`  Prices created: ${createdCount}`);
        console.log(`  Skipped (already exist): ${skippedCount}`);
        console.log('='.repeat(50));
    }
    catch (error) {
        console.error('Fatal error during fixtures creation:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Exécuter le script
main();
//# sourceMappingURL=createCardMarketPriceFixtures.js.map
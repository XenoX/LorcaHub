"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load environment variables
const envFile = process.env.NODE_ENV === 'production'
    ? '.env.production'
    : process.env.NODE_ENV === 'staging'
        ? '.env.staging'
        : '.env';
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), envFile) });
const execAsync = (0, util_1.promisify)(child_process_1.exec);
// ⚠️ SECURITY CHECK: Only allow fixtures creation in development
if (process.env.NODE_ENV !== 'development') {
    console.error('');
    console.error('❌ ERROR: This script can only be run in development mode!');
    console.error('');
    console.error('🔒 Security Protection:');
    console.error('   This script creates test data and should NEVER run in production.');
    console.error('');
    console.error('💡 To run this script, set NODE_ENV=development:');
    console.error('   NODE_ENV=development npm run fixtures');
    console.error('');
    console.error(`📊 Current environment: ${process.env.NODE_ENV || 'not set'}`);
    console.error('');
    process.exit(1);
}
console.log('✅ Environment check passed: Running in development mode');
console.log('');
const prisma = new client_1.PrismaClient({
    log: ['error'],
});
// Sample usernames and Discord usernames
const SAMPLE_USERS = [
    { username: 'LoraPlayer', discordUsername: 'LoraPlayer#1234', email: 'lora@example.com' },
    { username: 'MickeyFan', discordUsername: 'MickeyFan#5678', email: 'mickey@example.com' },
    { username: 'ElsaQueen', discordUsername: 'ElsaQueen#9012', email: 'elsa@example.com' },
    { username: 'StitchLover', discordUsername: 'StitchLover#3456', email: 'stitch@example.com' },
    { username: 'BelleDreamer', discordUsername: 'BelleDreamer#7890', email: 'belle@example.com' },
    { username: 'SimbaKing', discordUsername: 'SimbaKing#2345', email: 'simba@example.com' },
    { username: 'ArielWaves', discordUsername: 'ArielWaves#6789', email: 'ariel@example.com' },
    { username: 'MulanWarrior', discordUsername: 'MulanWarrior#0123', email: 'mulan@example.com' },
    { username: 'AliceWonder', discordUsername: 'AliceWonder#4567', email: 'alice@example.com' },
    { username: 'PeterPanFly', discordUsername: 'PeterPanFly#8901', email: 'peter@example.com' },
    { username: 'TinkerbellSpark', discordUsername: 'TinkerbellSpark#2468', email: 'tinker@example.com' },
    { username: 'RapunzelTower', discordUsername: 'RapunzelTower#1357', email: 'rapunzel@example.com' },
    { username: 'JasmineMagic', discordUsername: 'JasmineMagic#9753', email: 'jasmine@example.com' },
    { username: 'AladdinGenie', discordUsername: 'AladdinGenie#8642', email: 'aladdin@example.com' },
    { username: 'TarzanJungle', discordUsername: 'TarzanJungle#7531', email: 'tarzan@example.com' },
    { username: 'PocahontasWind', discordUsername: 'PocahontasWind#6420', email: 'pocahontas@example.com' },
    { username: 'HerculesPower', discordUsername: 'HerculesPower#5319', email: 'hercules@example.com' },
    { username: 'MeridaBrave', discordUsername: 'MeridaBrave#4208', email: 'merida@example.com' },
    { username: 'SnowWhiteDwarf', discordUsername: 'SnowWhiteDwarf#3197', email: 'snow@example.com' },
    { username: 'CinderellaGlass', discordUsername: 'CinderellaGlass#2086', email: 'cinderella@example.com' },
];
// YouTube URLs for sample decks
const YOUTUBE_URLS = [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=9bZkp7q19f0',
    'https://www.youtube.com/watch?v=kJQP7kiw5Fk',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=ZZ5LpwO-An4',
    'https://www.youtube.com/watch?v=CevxZvSJLk8',
];
// Deck templates with themes and target card counts
const DECK_TEMPLATES = [
    {
        name: 'Amber Control',
        colors: ['Amber'],
        archetypes: ['Control'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        youtubeUrl: YOUTUBE_URLS[0],
        description: 'A powerful control deck that focuses on board control and card advantage.',
    },
    {
        name: 'Ruby Aggro',
        colors: ['Ruby'],
        archetypes: ['Aggro', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        youtubeUrl: YOUTUBE_URLS[1],
        description: 'Fast and aggressive deck that aims to win quickly.',
    },
    {
        name: 'Sapphire Midrange',
        colors: ['Sapphire'],
        archetypes: ['Midrange'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 20, // Work in progress
        description: 'A balanced deck still under construction.',
    },
    {
        name: 'Amber Steel',
        colors: ['Amber', 'Steel'],
        archetypes: ['Control', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        youtubeUrl: YOUTUBE_URLS[2],
        description: 'Tournament-ready control deck with great synergy.',
    },
    {
        name: 'Emerald Ruby Songs',
        colors: ['Emerald', 'Ruby'],
        archetypes: ['Combo', 'Fun'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 65, // Overcapped for testing
        youtubeUrl: YOUTUBE_URLS[3],
        description: 'Fun combo deck focusing on song synergies. Needs trimming!',
    },
    {
        name: 'Amethyst Steel',
        colors: ['Amethyst', 'Steel'],
        archetypes: ['Midrange', 'Competitive'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Solid midrange strategy for competitive play.',
    },
    {
        name: 'Budget Starter',
        colors: ['Amber'],
        archetypes: ['Budget', 'Fun'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 10, // Just started
        description: 'Beginner-friendly budget deck, just getting started!',
    },
    {
        name: 'Sapphire Control',
        colors: ['Sapphire'],
        archetypes: ['Control'],
        format: client_1.DeckFormat.CORE,
        isPublic: false, // Private deck
        targetCards: 0, // Empty deck
        description: 'Planning stage - no cards added yet.',
    },
    {
        name: 'Steel Aggro',
        colors: ['Steel'],
        archetypes: ['Aggro'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        youtubeUrl: YOUTUBE_URLS[4],
        description: 'Aggressive steel deck with strong board presence.',
    },
    {
        name: 'Emerald Ramp',
        colors: ['Emerald'],
        archetypes: ['Ramp', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Ramp up to big threats quickly.',
    },
    {
        name: 'Amethyst Bounce',
        colors: ['Amethyst'],
        archetypes: ['Control', 'Fun'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 20, // Work in progress
        description: 'Bouncing cards back to hand for value.',
    },
    {
        name: 'Amber Amethyst',
        colors: ['Amber', 'Amethyst'],
        archetypes: ['Control', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        youtubeUrl: YOUTUBE_URLS[5],
        description: 'Control deck with great card draw and removal.',
    },
    {
        name: 'Ruby Sapphire',
        colors: ['Ruby', 'Sapphire'],
        archetypes: ['Aggro', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 65, // Overcapped
        description: 'Aggressive tempo deck - needs to cut 5 cards.',
    },
    {
        name: 'Emerald Sapphire',
        colors: ['Emerald', 'Sapphire'],
        archetypes: ['Midrange'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 10, // Just started
        description: 'Testing card combinations.',
    },
    {
        name: 'Steel Ruby',
        colors: ['Ruby', 'Steel'],
        archetypes: ['Aggro', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Fast and furious aggro deck.',
    },
    {
        name: 'Amber Emerald',
        colors: ['Amber', 'Emerald'],
        archetypes: ['Ramp', 'Fun'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 20, // Work in progress
        description: 'Ramping into big creatures.',
    },
    {
        name: 'Amethyst Sapphire',
        colors: ['Amethyst', 'Sapphire'],
        archetypes: ['Control'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Pure control with card advantage.',
    },
    {
        name: 'Emerald Steel',
        colors: ['Emerald', 'Steel'],
        archetypes: ['Midrange', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Balanced midrange deck.',
    },
    {
        name: 'Amber Ruby',
        colors: ['Amber', 'Ruby'],
        archetypes: ['Aggro', 'Fun'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 10, // Just started
        description: 'Experimenting with aggro strategies.',
    },
    {
        name: 'Amethyst Emerald',
        colors: ['Amethyst', 'Emerald'],
        archetypes: ['Combo', 'Fun'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 0, // Empty
        description: 'Brainstorming combo ideas.',
    },
    {
        name: 'Sapphire Steel',
        colors: ['Sapphire', 'Steel'],
        archetypes: ['Control', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Strong control deck with defensive synergies.',
    },
    {
        name: 'Ruby Test Deck',
        colors: ['Ruby'],
        archetypes: ['Aggro'],
        format: client_1.DeckFormat.CORE,
        isPublic: false,
        targetCards: 20, // Testing
        description: 'Private testing grounds.',
    },
    {
        name: 'Amber Sapphire Songs',
        colors: ['Amber', 'Sapphire'],
        archetypes: ['Combo', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Song-focused combo deck.',
    },
    {
        name: 'Amethyst Ruby Burn',
        colors: ['Amethyst', 'Ruby'],
        archetypes: ['Aggro', 'Fun'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 65, // Overcapped
        description: 'Burn everything! Too many cards right now.',
    },
    {
        name: 'Emerald Budget',
        colors: ['Emerald'],
        archetypes: ['Budget', 'Fun'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 10, // Starting out
        description: 'Budget-friendly deck for new players.',
    },
    {
        name: 'My Private Steel',
        colors: ['Steel'],
        archetypes: ['Midrange'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: false,
        targetCards: 0, // Empty
        description: 'Secret project in the works.',
    },
    {
        name: 'Experimental Amber',
        colors: ['Amber'],
        archetypes: ['Fun'],
        format: client_1.DeckFormat.CORE,
        isPublic: false,
        targetCards: 20, // Testing
        description: 'Trying new card combinations.',
    },
    {
        name: 'Tournament Winner',
        colors: ['Amber', 'Steel'],
        archetypes: ['Control', 'Competitive'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Won last tournament with this list!',
    },
    {
        name: 'Sapphire Songs',
        colors: ['Sapphire'],
        archetypes: ['Combo', 'Competitive'],
        format: client_1.DeckFormat.CORE,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Singing our way to victory.',
    },
    {
        name: 'Steel Defense',
        colors: ['Steel'],
        archetypes: ['Control'],
        format: client_1.DeckFormat.INFINITY,
        isPublic: true,
        targetCards: 60, // Complete deck
        description: 'Impenetrable defense strategy.',
    },
];
async function checkCardsExist() {
    const cardCount = await prisma.card.count();
    return cardCount > 0;
}
async function importCardsIfNeeded() {
    console.log('🔍 Checking if cards exist in database...');
    const cardsExist = await checkCardsExist();
    if (!cardsExist) {
        console.log('⚠️  No cards found in database. Importing cards...');
        console.log('📥 Please wait, this may take a few minutes...\n');
        try {
            // Run the import cards script
            await execAsync('npm run import:cards');
            console.log('\n✅ Cards imported successfully!');
        }
        catch (error) {
            console.error('❌ Failed to import cards:', error);
            throw error;
        }
    }
    else {
        console.log('✅ Cards already exist in database\n');
    }
}
async function createUsers() {
    console.log('👥 Creating test users...');
    const hashedPassword = await bcrypt_1.default.hash('password123', 10);
    const createdUsers = [];
    for (const userData of SAMPLE_USERS) {
        try {
            // Check if user already exists
            const existing = await prisma.user.findFirst({
                where: {
                    OR: [
                        { email: userData.email },
                        { username: userData.username },
                    ],
                },
            });
            if (existing) {
                console.log(`  ⏭️  User ${userData.username} already exists`);
                createdUsers.push(existing);
                continue;
            }
            const user = await prisma.user.create({
                data: {
                    username: userData.username,
                    email: userData.email,
                    password: hashedPassword,
                    discordUsername: userData.discordUsername,
                    preferredLanguage: 'en',
                },
            });
            createdUsers.push(user);
            console.log(`  ✅ Created user: ${user.username}`);
        }
        catch (error) {
            console.error(`  ❌ Error creating user ${userData.username}:`, error);
        }
    }
    console.log(`✅ Created/found ${createdUsers.length} users\n`);
    return createdUsers;
}
async function getRandomCards(colors, count, format) {
    // Get cards that match the deck colors and format
    const cards = await prisma.card.findMany({
        where: {
            colors: {
                hasSome: colors.length > 0 ? colors : undefined,
            },
            ...(format === client_1.DeckFormat.CORE ? { coreAllowed: true } : { infinityAllowed: true }),
        },
        take: count * 2, // Get more cards than needed to have variety
        include: {
            translations: {
                where: { language: 'en' },
            },
        },
    });
    // Shuffle and take the required count
    const shuffled = cards.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}
async function createDecks(users) {
    console.log('🎴 Creating test decks...');
    const createdDecks = [];
    for (const user of users) {
        // Each user gets 2-4 decks
        const numberOfDecks = Math.floor(Math.random() * 3) + 2; // 2, 3, or 4 decks
        // Get random templates for this user
        const shuffledTemplates = [...DECK_TEMPLATES].sort(() => Math.random() - 0.5);
        const userTemplates = shuffledTemplates.slice(0, numberOfDecks);
        for (const template of userTemplates) {
            try {
                // Check if deck already exists for this user with this name
                const existing = await prisma.deck.findFirst({
                    where: {
                        userId: user.id,
                        name: template.name,
                    },
                });
                if (existing) {
                    console.log(`  ⏭️  Deck "${template.name}" already exists for ${user.username}`);
                    createdDecks.push(existing);
                    continue;
                }
                // Skip deck creation if targetCards is 0
                if (template.targetCards === 0) {
                    // Create empty deck
                    const deck = await prisma.deck.create({
                        data: {
                            userId: user.id,
                            name: template.name,
                            description: template.description,
                            youtubeUrl: template.youtubeUrl,
                            format: template.format,
                            colors: template.colors,
                            archetypes: template.archetypes,
                            isPublic: template.isPublic,
                            isValid: false,
                        },
                    });
                    createdDecks.push(deck);
                    console.log(`  ✅ Created empty deck: "${deck.name}" for ${user.username} (0 cards)`);
                    continue;
                }
                // Calculate how many unique cards we need
                // We need enough unique cards to reach the target with varying quantities
                const uniqueCardsNeeded = Math.max(1, Math.ceil(template.targetCards / 3.5));
                // Get random cards for the deck
                const cardsForDeck = await getRandomCards(template.colors, uniqueCardsNeeded, template.format);
                if (cardsForDeck.length === 0) {
                    console.log(`  ⚠️  No cards found for deck "${template.name}" with colors ${template.colors.join(', ')}`);
                    continue;
                }
                // Calculate card quantities to reach target exactly
                let remainingCards = template.targetCards;
                const cardQuantities = [];
                // Strategy: fill with 4x, then 3x, then 2x, then 1x until we reach target
                let cardIndex = 0;
                // Phase 1: Add 4x cards
                while (remainingCards >= 4 && cardIndex < cardsForDeck.length) {
                    cardQuantities.push({
                        cardId: cardsForDeck[cardIndex].id,
                        quantity: 4,
                    });
                    remainingCards -= 4;
                    cardIndex++;
                }
                // Phase 2: Add 3x cards
                while (remainingCards >= 3 && cardIndex < cardsForDeck.length) {
                    cardQuantities.push({
                        cardId: cardsForDeck[cardIndex].id,
                        quantity: 3,
                    });
                    remainingCards -= 3;
                    cardIndex++;
                }
                // Phase 3: Add 2x cards
                while (remainingCards >= 2 && cardIndex < cardsForDeck.length) {
                    cardQuantities.push({
                        cardId: cardsForDeck[cardIndex].id,
                        quantity: 2,
                    });
                    remainingCards -= 2;
                    cardIndex++;
                }
                // Phase 4: Add 1x cards for remaining
                while (remainingCards > 0 && cardIndex < cardsForDeck.length) {
                    cardQuantities.push({
                        cardId: cardsForDeck[cardIndex].id,
                        quantity: 1,
                    });
                    remainingCards -= 1;
                    cardIndex++;
                }
                // Create deck with cards
                const deck = await prisma.deck.create({
                    data: {
                        userId: user.id,
                        name: template.name,
                        description: template.description,
                        youtubeUrl: template.youtubeUrl,
                        format: template.format,
                        colors: template.colors,
                        archetypes: template.archetypes,
                        isPublic: template.isPublic,
                        isValid: false, // Will be validated later
                        deckCards: {
                            create: cardQuantities,
                        },
                    },
                    include: {
                        deckCards: {
                            include: {
                                card: true,
                            },
                        },
                    },
                });
                // Calculate actual card count
                const actualCardCount = deck.deckCards.reduce((sum, dc) => sum + dc.quantity, 0);
                createdDecks.push(deck);
                console.log(`  ✅ Created deck: "${deck.name}" for ${user.username} (${actualCardCount} cards, ${deck.deckCards.length} unique)`);
            }
            catch (error) {
                console.error(`  ❌ Error creating deck "${template.name}" for ${user.username}:`, error);
            }
        }
    }
    console.log(`✅ Created/found ${createdDecks.length} decks\n`);
    return createdDecks;
}
async function createLikes(users, decks) {
    console.log('❤️  Creating deck likes...');
    let likesCount = 0;
    // Only like public decks
    const publicDecks = decks.filter(d => d.isPublic);
    for (const deck of publicDecks) {
        // Get random users to like this deck (between 3 and 12 users for more variety)
        const numberOfLikes = Math.floor(Math.random() * 10) + 3;
        const shuffledUsers = [...users].sort(() => Math.random() - 0.5);
        const likingUsers = shuffledUsers.slice(0, numberOfLikes);
        for (const user of likingUsers) {
            // Don't allow users to like their own decks
            if (user.id === deck.userId) {
                continue;
            }
            try {
                // Check if like already exists
                const existing = await prisma.deckLike.findUnique({
                    where: {
                        deckId_userId: {
                            deckId: deck.id,
                            userId: user.id,
                        },
                    },
                });
                if (existing) {
                    continue;
                }
                await prisma.deckLike.create({
                    data: {
                        deckId: deck.id,
                        userId: user.id,
                    },
                });
                likesCount++;
            }
            catch (error) {
                // Ignore unique constraint errors (like already exists)
            }
        }
    }
    console.log(`✅ Created ${likesCount} likes\n`);
}
async function createFixtures() {
    try {
        console.log('🚀 Starting fixtures creation...\n');
        // Step 1: Check if cards exist, import if needed
        await importCardsIfNeeded();
        // Step 2: Create users
        const users = await createUsers();
        if (users.length === 0) {
            console.log('❌ No users created. Aborting fixtures creation.');
            return;
        }
        // Step 3: Create decks
        const decks = await createDecks(users);
        if (decks.length === 0) {
            console.log('❌ No decks created. Aborting fixtures creation.');
            return;
        }
        // Step 4: Create likes
        await createLikes(users, decks);
        console.log('🎉 Fixtures created successfully!');
        console.log('\n📊 Summary:');
        console.log(`  - ${users.length} users`);
        console.log(`  - ${decks.length} decks`);
        console.log(`  - ${decks.filter(d => d.isPublic).length} public decks`);
        console.log('\n🔑 Test credentials:');
        console.log('  Email: lora@example.com');
        console.log('  Password: password123');
        console.log('\n  (All test users use the same password)');
    }
    catch (error) {
        console.error('❌ Fixtures creation failed:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Run fixtures creation
createFixtures();
//# sourceMappingURL=createFixtures.js.map
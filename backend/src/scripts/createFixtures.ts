import { PrismaClient, DeckFormat } from '@prisma/client';
import bcrypt from 'bcrypt';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const prisma = new PrismaClient({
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
];

// Deck templates with themes
const DECK_TEMPLATES = [
  {
    name: 'Amber Control',
    colors: ['Amber'],
    archetypes: ['Control'],
    format: DeckFormat.INFINITY,
    isPublic: true,
  },
  {
    name: 'Ruby Aggro',
    colors: ['Ruby'],
    archetypes: ['Aggro', 'Competitive'],
    format: DeckFormat.INFINITY,
    isPublic: true,
  },
  {
    name: 'Sapphire Midrange',
    colors: ['Sapphire'],
    archetypes: ['Midrange'],
    format: DeckFormat.CORE,
    isPublic: true,
  },
  {
    name: 'Amber Steel',
    colors: ['Amber', 'Steel'],
    archetypes: ['Control', 'Competitive'],
    format: DeckFormat.INFINITY,
    isPublic: true,
  },
  {
    name: 'Emerald Ruby Songs',
    colors: ['Emerald', 'Ruby'],
    archetypes: ['Combo', 'Fun'],
    format: DeckFormat.INFINITY,
    isPublic: true,
  },
  {
    name: 'Amethyst Steel',
    colors: ['Amethyst', 'Steel'],
    archetypes: ['Midrange', 'Competitive'],
    format: DeckFormat.CORE,
    isPublic: true,
  },
  {
    name: 'Budget Starter',
    colors: ['Amber'],
    archetypes: ['Budget', 'Fun'],
    format: DeckFormat.INFINITY,
    isPublic: true,
  },
  {
    name: 'Sapphire Control',
    colors: ['Sapphire'],
    archetypes: ['Control'],
    format: DeckFormat.CORE,
    isPublic: false, // Private deck
  },
];

async function checkCardsExist(): Promise<boolean> {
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
    } catch (error) {
      console.error('❌ Failed to import cards:', error);
      throw error;
    }
  } else {
    console.log('✅ Cards already exist in database\n');
  }
}

async function createUsers() {
  console.log('👥 Creating test users...');

  const hashedPassword = await bcrypt.hash('password123', 10);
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
    } catch (error) {
      console.error(`  ❌ Error creating user ${userData.username}:`, error);
    }
  }

  console.log(`✅ Created/found ${createdUsers.length} users\n`);
  return createdUsers;
}

async function getRandomCards(colors: string[], count: number, format: DeckFormat) {
  // Get cards that match the deck colors and format
  const cards = await prisma.card.findMany({
    where: {
      colors: {
        hasSome: colors.length > 0 ? colors : undefined,
      },
      ...(format === DeckFormat.CORE ? { coreAllowed: true } : { infinityAllowed: true }),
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

async function createDecks(users: any[]) {
  console.log('🎴 Creating test decks...');

  const createdDecks = [];

  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    const template = DECK_TEMPLATES[i % DECK_TEMPLATES.length];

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

      // Get random cards for the deck
      const cardsForDeck = await getRandomCards(template.colors, 15, template.format);

      if (cardsForDeck.length === 0) {
        console.log(`  ⚠️  No cards found for deck "${template.name}" with colors ${template.colors.join(', ')}`);
        continue;
      }

      // Create deck with cards
      const deck = await prisma.deck.create({
        data: {
          userId: user.id,
          name: template.name,
          format: template.format,
          colors: template.colors,
          archetypes: template.archetypes,
          isPublic: template.isPublic,
          isValid: false, // Will be validated later
          deckCards: {
            create: cardsForDeck.map((card, index) => ({
              cardId: card.id,
              // Distribute quantities: 4x for first few cards, then 3x, 2x, 1x
              quantity: index < 5 ? 4 : index < 10 ? 3 : index < 13 ? 2 : 1,
            })),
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

      createdDecks.push(deck);
      console.log(`  ✅ Created deck: "${deck.name}" for ${user.username} (${deck.deckCards.length} unique cards)`);
    } catch (error) {
      console.error(`  ❌ Error creating deck for ${user.username}:`, error);
    }
  }

  console.log(`✅ Created/found ${createdDecks.length} decks\n`);
  return createdDecks;
}

async function createLikes(users: any[], decks: any[]) {
  console.log('❤️  Creating deck likes...');

  let likesCount = 0;

  // Only like public decks
  const publicDecks = decks.filter(d => d.isPublic);

  for (const deck of publicDecks) {
    // Get random users to like this deck (between 1 and 5 users)
    const numberOfLikes = Math.floor(Math.random() * 5) + 1;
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
      } catch (error) {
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
  } catch (error) {
    console.error('❌ Fixtures creation failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run fixtures creation
createFixtures();

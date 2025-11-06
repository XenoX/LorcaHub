"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
async function seedTournaments() {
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
    console.log('🎯 Starting tournament fixtures...');
    // Clean existing tournament data
    console.log('🧹 Cleaning existing tournament data...');
    await database_1.prisma.tournamentDeckCard.deleteMany();
    await database_1.prisma.tournamentDeck.deleteMany();
    await database_1.prisma.tournamentParticipant.deleteMany();
    await database_1.prisma.tournament.deleteMany();
    // Create test users
    console.log('👥 Creating test users...');
    const password = await bcrypt_1.default.hash('password123', 10);
    // Tournament organizer (main user)
    const organizer = await database_1.prisma.user.upsert({
        where: { email: 'organizer@test.com' },
        update: {},
        create: {
            email: 'organizer@test.com',
            username: 'TournamentOrganizer',
            password,
            role: client_1.UserRole.USER,
            preferredLanguage: 'fr',
        },
    });
    // Admin user
    const admin = await database_1.prisma.user.upsert({
        where: { email: 'admin@test.com' },
        update: {},
        create: {
            email: 'admin@test.com',
            username: 'AdminUser',
            password,
            role: client_1.UserRole.ADMIN,
            preferredLanguage: 'fr',
        },
    });
    // Create 50 player users (for large tournaments)
    const players = [];
    for (let i = 1; i <= 50; i++) {
        const player = await database_1.prisma.user.upsert({
            where: { email: `player${i}@test.com` },
            update: {},
            create: {
                email: `player${i}@test.com`,
                username: `Player${i}`,
                password,
                role: client_1.UserRole.USER,
                preferredLanguage: 'fr',
            },
        });
        players.push(player);
    }
    // Create judges
    const judges = [];
    for (let i = 1; i <= 3; i++) {
        const judge = await database_1.prisma.user.upsert({
            where: { email: `judge${i}@test.com` },
            update: {},
            create: {
                email: `judge${i}@test.com`,
                username: `Judge${i}`,
                password,
                role: client_1.UserRole.USER,
                preferredLanguage: 'fr',
            },
        });
        judges.push(judge);
    }
    // Create streamers
    const streamers = [];
    for (let i = 1; i <= 2; i++) {
        const streamer = await database_1.prisma.user.upsert({
            where: { email: `streamer${i}@test.com` },
            update: {},
            create: {
                email: `streamer${i}@test.com`,
                username: `Streamer${i}`,
                password,
                role: client_1.UserRole.USER,
                preferredLanguage: 'fr',
            },
        });
        streamers.push(streamer);
    }
    console.log(`✅ Created ${players.length} players, ${judges.length} judges, ${streamers.length} streamers`);
    // Get some existing cards for decks
    const cards = await database_1.prisma.card.findMany({
        take: 60,
        where: {
            coreAllowed: true,
        },
    });
    if (cards.length < 60) {
        console.log('⚠️  Not enough cards in database. Please import cards first.');
        return;
    }
    // Create decks for players (2 decks per player: CORE and INFINITY)
    console.log('🎴 Creating decks for players...');
    const playerDecks = [];
    for (let i = 0; i < players.length; i++) {
        const player = players[i];
        const deckCards = cards.slice(0, 60);
        // Create CORE deck
        const coreDeck = await database_1.prisma.deck.create({
            data: {
                userId: player.id,
                name: `${player.username}'s CORE Deck`,
                format: client_1.DeckFormat.CORE,
                colors: ['Amber', 'Amethyst'],
                isValid: true,
                isPublic: false,
                deckCards: {
                    create: deckCards.map((card) => ({
                        cardId: card.id,
                        quantity: 1,
                        isSideboard: false,
                    })),
                },
            },
        });
        playerDecks.push({ playerId: player.id, deck: coreDeck });
        // Create INFINITY deck
        const infinityDeck = await database_1.prisma.deck.create({
            data: {
                userId: player.id,
                name: `${player.username}'s INFINITY Deck`,
                format: client_1.DeckFormat.INFINITY,
                colors: ['Ruby', 'Sapphire'],
                isValid: true,
                isPublic: false,
                deckCards: {
                    create: deckCards.map((card) => ({
                        cardId: card.id,
                        quantity: 1,
                        isSideboard: false,
                    })),
                },
            },
        });
        playerDecks.push({ playerId: player.id, deck: infinityDeck });
    }
    console.log(`✅ Created ${playerDecks.length} decks (${players.length * 2})`);
    // Helper function to create tournament deck snapshot
    async function createTournamentDeckSnapshot(deckId) {
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                deckCards: true,
            },
        });
        if (!deck)
            throw new Error('Deck not found');
        return await database_1.prisma.tournamentDeck.create({
            data: {
                name: deck.name,
                format: deck.format,
                colors: deck.colors,
                isValid: deck.isValid,
                originalDeckId: deck.id,
                cards: {
                    create: deck.deckCards.map((dc) => ({
                        cardId: dc.cardId,
                        quantity: dc.quantity,
                        isSideboard: dc.isSideboard,
                    })),
                },
            },
        });
    }
    // ========================================
    // DRAFT TOURNAMENTS
    // ========================================
    console.log('📝 Creating DRAFT tournaments...');
    // DRAFT 1: SE 8 joueurs BO3 CORE sans deck requis
    const draftT1 = await database_1.prisma.tournament.create({
        data: {
            name: '[DRAFT] SE 8 Slots BO3 CORE Sans Deck',
            startDate: new Date('2025-12-01T10:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Paris, France',
            description: '<p>Tournoi brouillon - Single Elimination 8 joueurs</p>',
            maxPlayers: 8,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: false,
            isPublic: false,
            status: client_1.TournamentStatus.DRAFT,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO3,
            requireDeckRegistration: false,
            thirdPlaceMatch: true,
            roundDurationMinutes: 50,
        },
    });
    // DRAFT 2: Swiss 16 joueurs BO1 INFINITY avec deck requis
    const draftT2 = await database_1.prisma.tournament.create({
        data: {
            name: '[DRAFT] Swiss 16 Slots BO1 INFINITY Avec Deck',
            startDate: new Date('2025-12-05T14:00:00Z'),
            playType: client_1.TournamentPlayType.REMOTE,
            location: 'Discord',
            description: '<p>Tournoi brouillon - Swiss INFINITY avec enregistrement de deck obligatoire</p>',
            maxPlayers: 16,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.DRAFT,
            creatorId: admin.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SWISS,
            numberOfRounds: 4,
            matchFormat: client_1.MatchFormat.BO1,
            requireDeckRegistration: true,
            roundDurationMinutes: 40,
        },
    });
    // DRAFT 3: Hybrid 32 joueurs BO3 CORE
    const draftT3 = await database_1.prisma.tournament.create({
        data: {
            name: '[DRAFT] Hybrid 32 Slots BO3 CORE',
            startDate: new Date('2025-12-10T09:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Lyon, France',
            description: '<p>Tournoi brouillon - Hybrid 32 joueurs</p>',
            maxPlayers: 32,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: false,
            isPublic: true,
            status: client_1.TournamentStatus.DRAFT,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.HYBRID,
            numberOfRounds: 5,
            matchFormat: client_1.MatchFormat.BO3,
            topCutSize: 8,
            topCutMatchFormat: client_1.MatchFormat.BO5,
            requireDeckRegistration: true,
            thirdPlaceMatch: true,
            roundDurationMinutes: 60,
        },
    });
    // ========================================
    // PUBLISHED TOURNAMENTS - Sans participants
    // ========================================
    console.log('📢 Creating PUBLISHED tournaments without participants...');
    // PUB NO PART 1: SE 8 BO1 CORE
    const pubNoPartT1 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] SE 8 Slots BO1 CORE - Inscriptions Ouvertes',
            startDate: new Date('2025-11-20T10:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Bordeaux, France',
            description: '<p>Tournoi Single Elimination BO1 - Aucune inscription pour le moment</p>',
            maxPlayers: 8,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO1,
            requireDeckRegistration: false,
            thirdPlaceMatch: false,
            roundDurationMinutes: 30,
        },
    });
    // PUB NO PART 2: Swiss 16 BO3 INFINITY avec deck
    const pubNoPartT2 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] Swiss 16 Slots BO3 INFINITY - Deck Requis',
            startDate: new Date('2025-11-22T14:00:00Z'),
            playType: client_1.TournamentPlayType.REMOTE,
            location: 'Discord #tournoi',
            description: '<p>Tournoi Swiss INFINITY en ligne - Deck obligatoire !</p>',
            maxPlayers: 16,
            entryFee: 5,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: admin.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SWISS,
            numberOfRounds: 4,
            matchFormat: client_1.MatchFormat.BO3,
            requireDeckRegistration: true,
            roundDurationMinutes: 50,
        },
    });
    // ========================================
    // PUBLISHED TOURNAMENTS - Avec participants
    // ========================================
    console.log('👥 Creating PUBLISHED tournaments with participants...');
    // PUB WITH PART 1: Swiss 16 BO3 CORE avec 10 joueurs
    const pubWithT1 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] Swiss 16 Slots BO3 CORE - 10/16 inscrits',
            startDate: new Date('2025-11-25T14:00:00Z'),
            playType: client_1.TournamentPlayType.REMOTE,
            location: 'https://discord.gg/lorcana',
            description: '<p>Tournoi gratuit en ligne ! Il reste des places !</p>',
            maxPlayers: 16,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: organizer.id,
            tournamentOrganizerId: organizer.id,
            headJudgeId: judges[0].id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SWISS,
            numberOfRounds: 4,
            matchFormat: client_1.MatchFormat.BO3,
            requireDeckRegistration: false,
            roundDurationMinutes: 50,
        },
    });
    // Add 10 approved players
    const pubWithT1CoreDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(0, 10);
    for (let i = 0; i < pubWithT1CoreDecks.length; i++) {
        const playerDeck = pubWithT1CoreDecks[i];
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT1.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
            },
        });
    }
    // PUB WITH PART 2: SE 64 BO1 INFINITY GROS TOURNOI avec 40 joueurs approuvés
    const pubWithT2 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] SE 64 Slots BO1 INFINITY - GROS TOURNOI 40/64',
            startDate: new Date('2025-11-28T09:00:00Z'),
            endDate: new Date('2025-11-28T20:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Convention Center Paris, France',
            description: '<p>GROS TOURNOI Single Elimination 64 joueurs ! Format INFINITY, BO1 rapide</p><ul><li>PAF: 10€</li><li>Dotation: 500€</li><li>Stream live</li></ul>',
            maxPlayers: 64,
            entryFee: 10,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: false,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: admin.id,
            tournamentOrganizerId: organizer.id,
            headJudgeId: judges[0].id,
            timezone: 'Europe/Paris',
            organizedBy: 'Lorcana France Championship',
            streamUrl: 'https://twitch.tv/lorcana_championship',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO1,
            requireDeckRegistration: true,
            thirdPlaceMatch: false,
            roundDurationMinutes: 35,
        },
    });
    // Add 40 approved players (INFINITY format)
    const pubWithT2InfinityDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(0, 40);
    for (let i = 0; i < pubWithT2InfinityDecks.length; i++) {
        const playerDeck = pubWithT2InfinityDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT2.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add judges and streamers
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: pubWithT2.id,
            userId: judges[1].id,
            role: client_1.ParticipantRole.JUDGE,
            status: client_1.ParticipantStatus.APPROVED,
        },
    });
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: pubWithT2.id,
            userId: judges[2].id,
            role: client_1.ParticipantRole.JUDGE,
            status: client_1.ParticipantStatus.APPROVED,
        },
    });
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: pubWithT2.id,
            userId: streamers[0].id,
            role: client_1.ParticipantRole.STREAMER,
            status: client_1.ParticipantStatus.APPROVED,
            streamUrl: 'https://twitch.tv/lorcana_championship',
        },
    });
    // PUB WITH PART 3: Hybrid 32 BO3 CORE avec 25 joueurs + 5 pending
    const pubWithT3 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] Hybrid 32 Slots BO3 CORE - 25 approuvés + 5 en attente',
            startDate: new Date('2025-11-30T09:00:00Z'),
            endDate: new Date('2025-11-30T18:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Marseille, France',
            description: '<p>Tournoi Hybrid CORE ! Swiss 5 rondes puis Top 8</p>',
            maxPlayers: 32,
            entryFee: 8,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.HYBRID,
            numberOfRounds: 5,
            matchFormat: client_1.MatchFormat.BO3,
            topCutSize: 8,
            topCutMatchFormat: client_1.MatchFormat.BO5,
            requireDeckRegistration: true,
            thirdPlaceMatch: true,
            roundDurationMinutes: 55,
        },
    });
    // Add 25 approved players
    const pubWithT3CoreDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(10, 35);
    for (let i = 0; i < 25; i++) {
        const playerDeck = pubWithT3CoreDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT3.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 5 pending players
    for (let i = 25; i < 30; i++) {
        const playerDeck = pubWithT3CoreDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT3.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.PENDING,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
                notes: 'En attente de validation du paiement',
            },
        });
    }
    // PUB WITH PART 4: SE 32 BO3 INFINITY avec 32 joueurs COMPLET
    const pubWithT4 = await database_1.prisma.tournament.create({
        data: {
            name: '[PUBLISHED] SE 32 Slots BO3 INFINITY - COMPLET 32/32',
            startDate: new Date('2025-12-02T10:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Nice, France',
            description: '<p>Tournoi COMPLET ! Liste d\'attente disponible</p>',
            maxPlayers: 32,
            entryFee: 12,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: false,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: admin.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO3,
            requireDeckRegistration: true,
            thirdPlaceMatch: true,
            roundDurationMinutes: 50,
        },
    });
    // Add 32 approved players (FULL)
    const pubWithT4InfinityDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(0, 32);
    for (let i = 0; i < pubWithT4InfinityDecks.length; i++) {
        const playerDeck = pubWithT4InfinityDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT4.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 3 waitlisted players
    const pubWithT4WaitlistDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(32, 35);
    for (const playerDeck of pubWithT4WaitlistDecks) {
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: pubWithT4.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.WAITLISTED,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
                notes: 'Sur liste d\'attente',
            },
        });
    }
    console.log('✨ Tournament fixtures completed!');
    console.log('\n📊 Summary:');
    console.log(`- Users created: ${players.length + judges.length + streamers.length + 2}`);
    console.log(`- Tournaments created: 10`);
    console.log('  - DRAFT: 3 (SE, Swiss, Hybrid)');
    console.log('  - PUBLISHED without participants: 2');
    console.log('  - PUBLISHED with participants: 5 (including 1 large 40/64 tournament)');
    console.log('\n🎯 Tournament configurations:');
    console.log('  - Structures: SE, Swiss, Hybrid');
    console.log('  - Formats: CORE, INFINITY');
    console.log('  - Match formats: BO1, BO3, BO5');
    console.log('  - Sizes: 8, 16, 32, 64 slots');
    console.log('  - Deck registration: Required and Optional');
    console.log('\n🔐 Test accounts:');
    console.log('- Organizer: organizer@test.com / password123');
    console.log('- Admin: admin@test.com / password123');
    console.log(`- Players: player1@test.com to player${players.length}@test.com / password123`);
    console.log('- Judges: judge1@test.com to judge3@test.com / password123');
    console.log('- Streamers: streamer1@test.com to streamer2@test.com / password123');
}
seedTournaments()
    .catch((e) => {
    console.error('❌ Error seeding tournaments:', e);
    process.exit(1);
})
    .finally(async () => {
    await database_1.prisma.$disconnect();
});
//# sourceMappingURL=seedTournaments.js.map
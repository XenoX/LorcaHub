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
    // Create 15 player users
    const players = [];
    for (let i = 1; i <= 15; i++) {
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
    // TOURNAMENT 1: DRAFT Single Elimination (Non publié)
    // ========================================
    console.log('📝 Creating DRAFT Single Elimination tournament...');
    const tournament1 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Brouillon - Single Elimination 8 joueurs',
            startDate: new Date('2025-12-01T10:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Paris, France',
            description: '<p>Tournoi en élimination directe pour 8 joueurs. Encore en préparation.</p>',
            maxPlayers: 8,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: false,
            isPublic: false,
            status: client_1.TournamentStatus.DRAFT,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO3,
            thirdPlaceMatch: true,
            roundDurationMinutes: 50,
        },
    });
    // ========================================
    // TOURNAMENT 2: PUBLISHED Swiss sans PAF (Auto-approve)
    // ========================================
    console.log('🎮 Creating PUBLISHED Swiss tournament without entry fee...');
    const tournament2 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Core Gratuit - Inscriptions Ouvertes',
            startDate: new Date('2025-11-15T14:00:00Z'),
            endDate: new Date('2025-11-15T20:00:00Z'),
            playType: client_1.TournamentPlayType.REMOTE,
            location: 'https://discord.gg/lorcana',
            description: '<p>Tournoi gratuit en ligne ! Inscriptions automatiques, venez nombreux !</p>',
            maxPlayers: 32,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: organizer.id,
            tournamentOrganizerId: organizer.id,
            headJudgeId: judges[0].id,
            timezone: 'Europe/Paris',
            imageUrl: 'https://placehold.co/800x400/4338ca/ffffff?text=Core+Tournament',
            structure: client_1.TournamentStructure.SWISS,
            numberOfRounds: 5,
            matchFormat: client_1.MatchFormat.BO3,
            roundDurationMinutes: 50,
        },
    });
    // Add 5 approved players
    const tournament2CoreDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(0, 5);
    for (let i = 0; i < tournament2CoreDecks.length; i++) {
        const playerDeck = tournament2CoreDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament2.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 1 approved judge
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: tournament2.id,
            userId: judges[1].id,
            role: client_1.ParticipantRole.JUDGE,
            status: client_1.ParticipantStatus.APPROVED,
        },
    });
    // Add 1 approved streamer
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: tournament2.id,
            userId: streamers[0].id,
            role: client_1.ParticipantRole.STREAMER,
            status: client_1.ParticipantStatus.APPROVED,
            streamUrl: 'https://twitch.tv/lorcanastreamer1',
        },
    });
    // ========================================
    // TOURNAMENT 3: PUBLISHED Hybrid avec PAF (Require approval)
    // ========================================
    console.log('💰 Creating PUBLISHED Hybrid tournament with entry fee...');
    const tournament3 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Infinity Compétitif Hybrid - PAF 10€',
            startDate: new Date('2025-11-20T09:00:00Z'),
            endDate: new Date('2025-11-20T18:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Lyon, France',
            description: '<p>Tournoi compétitif Hybrid avec dotation ! PAF : 10€</p><p>4 rondes Swiss + Top 8 en élimination directe</p><ul><li>1er : 100€</li><li>2ème : 50€</li><li>3ème : 25€</li></ul>',
            maxPlayers: 32,
            entryFee: 10,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: false,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: admin.id,
            timezone: 'Europe/Paris',
            organizedBy: 'Association Lorcana Lyon',
            structure: client_1.TournamentStructure.HYBRID,
            numberOfRounds: 4,
            matchFormat: client_1.MatchFormat.BO3,
            topCutSize: 8,
            topCutMatchFormat: client_1.MatchFormat.BO5,
            thirdPlaceMatch: true,
            roundDurationMinutes: 60,
        },
    });
    // Add 3 approved players (INFINITY format)
    const tournament3InfinityDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(0, 3);
    for (let i = 0; i < tournament3InfinityDecks.length; i++) {
        const playerDeck = tournament3InfinityDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament3.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 2 pending players (waiting approval)
    const tournament3PendingDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(3, 5);
    for (let i = 0; i < tournament3PendingDecks.length; i++) {
        const playerDeck = tournament3PendingDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament3.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.PENDING,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
                notes: 'En attente de validation du paiement',
            },
        });
    }
    // Add 1 rejected player
    const rejectedPlayerDeck = playerDecks.find(pd => pd.deck.format === client_1.DeckFormat.INFINITY &&
        !tournament3InfinityDecks.some(d => d.deck.id === pd.deck.id) &&
        !tournament3PendingDecks.some(d => d.deck.id === pd.deck.id));
    if (rejectedPlayerDeck) {
        const tournamentDeck = await createTournamentDeckSnapshot(rejectedPlayerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament3.id,
                userId: rejectedPlayerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.REJECTED,
                deckId: rejectedPlayerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 1 withdrawn player
    const withdrawnPlayerDeck = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(6, 7)[0];
    if (withdrawnPlayerDeck) {
        const tournamentDeck = await createTournamentDeckSnapshot(withdrawnPlayerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament3.id,
                userId: withdrawnPlayerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.WITHDRAWN,
                deckId: withdrawnPlayerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add pending judge
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: tournament3.id,
            userId: judges[2].id,
            role: client_1.ParticipantRole.JUDGE,
            status: client_1.ParticipantStatus.PENDING,
            notes: 'Disponible tout le week-end',
        },
    });
    // ========================================
    // TOURNAMENT 4: Single Elimination COMPLET avec liste d'attente
    // ========================================
    console.log('📋 Creating Single Elimination tournament FULL with waitlist...');
    const tournament4 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Single Elimination Complet - 16 joueurs',
            startDate: new Date('2025-11-25T10:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Marseille, France',
            description: '<p>Tournoi Single Elimination BO1 ! 16 places + 4 en liste d\'attente</p>',
            maxPlayers: 16,
            entryFee: 5,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.PUBLISHED,
            creatorId: organizer.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO1,
            thirdPlaceMatch: false,
            roundDurationMinutes: 40,
        },
    });
    // Add 15 approved players (ALMOST FULL) - Filter only players with CORE decks
    const corePlayerDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(0, 15);
    for (let i = 0; i < corePlayerDecks.length; i++) {
        const playerDeck = corePlayerDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament4.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    // Add 0 WAITLISTED players (presque complet, 15/16)
    const waitlistPlayerDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(15, 15);
    for (let i = 0; i < waitlistPlayerDecks.length; i++) {
        const playerDeck = waitlistPlayerDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament4.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.WAITLISTED,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
                notes: 'Sur liste d\'attente',
            },
        });
    }
    // ========================================
    // TOURNAMENT 5: ONGOING Hybrid (En cours)
    // ========================================
    console.log('▶️  Creating ONGOING Hybrid tournament...');
    const tournament5 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Hybrid en Cours - Phase Swiss',
            startDate: new Date('2025-11-08T09:00:00Z'),
            endDate: new Date('2025-11-08T18:00:00Z'),
            playType: client_1.TournamentPlayType.PHYSICAL,
            location: 'Toulouse, France',
            description: '<p>Tournoi Hybrid en cours ! Phase Swiss 3/4 rondes, puis Top 4 en élimination</p>',
            maxPlayers: 12,
            format: client_1.TournamentFormat.INFINITY,
            proxiesAllowed: false,
            isPublic: true,
            status: client_1.TournamentStatus.ONGOING,
            creatorId: organizer.id,
            streamUrl: 'https://twitch.tv/lorcana_toulouse',
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.HYBRID,
            numberOfRounds: 4,
            matchFormat: client_1.MatchFormat.BO3,
            topCutSize: 4,
            topCutMatchFormat: client_1.MatchFormat.BO5,
            thirdPlaceMatch: true,
            roundDurationMinutes: 55,
        },
    });
    // Add 12 approved players (INFINITY format)
    const tournament5InfinityDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.INFINITY).slice(0, 12);
    for (let i = 0; i < tournament5InfinityDecks.length; i++) {
        const playerDeck = tournament5InfinityDecks[i];
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament5.id,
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
            tournamentId: tournament5.id,
            userId: judges[0].id,
            role: client_1.ParticipantRole.JUDGE,
            status: client_1.ParticipantStatus.APPROVED,
        },
    });
    await database_1.prisma.tournamentParticipant.create({
        data: {
            tournamentId: tournament5.id,
            userId: streamers[1].id,
            role: client_1.ParticipantRole.STREAMER,
            status: client_1.ParticipantStatus.APPROVED,
            streamUrl: 'https://youtube.com/lorcana_toulouse',
        },
    });
    // ========================================
    // TOURNAMENT 6: COMPLETED Single Elimination (Terminé)
    // ========================================
    console.log('✅ Creating COMPLETED Single Elimination tournament...');
    const tournament6 = await database_1.prisma.tournament.create({
        data: {
            name: 'Tournoi Single Elimination Terminé - Champion connu',
            startDate: new Date('2025-11-01T10:00:00Z'),
            endDate: new Date('2025-11-01T19:00:00Z'),
            playType: client_1.TournamentPlayType.REMOTE,
            location: 'https://discord.gg/lorcana-finished',
            description: '<p>Tournoi Single Elimination terminé ! Félicitations aux participants.</p><p><strong>Champion : Player1</strong></p>',
            maxPlayers: 8,
            format: client_1.TournamentFormat.CORE,
            proxiesAllowed: true,
            isPublic: true,
            status: client_1.TournamentStatus.COMPLETED,
            creatorId: admin.id,
            timezone: 'Europe/Paris',
            structure: client_1.TournamentStructure.SINGLE_ELIMINATION,
            matchFormat: client_1.MatchFormat.BO3,
            thirdPlaceMatch: true,
            roundDurationMinutes: 50,
        },
    });
    // Add 8 approved players (CORE format) - reuse players from earlier
    const tournament6CoreDecks = playerDecks.filter(pd => pd.deck.format === client_1.DeckFormat.CORE).slice(0, 8);
    for (let i = 0; i < tournament6CoreDecks.length; i++) {
        const playerDeck = tournament6CoreDecks[i];
        // Check if deck was already used - if so, create a new snapshot
        const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);
        await database_1.prisma.tournamentParticipant.create({
            data: {
                tournamentId: tournament6.id,
                userId: playerDeck.playerId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder: i + 1,
                deckId: playerDeck.deck.id,
                tournamentDeckId: tournamentDeck.id,
            },
        });
    }
    console.log('✨ Tournament fixtures completed!');
    console.log('\n📊 Summary:');
    console.log(`- Users created: ${players.length + judges.length + streamers.length + 2}`);
    console.log(`- Tournaments created: 6`);
    console.log('  - DRAFT: 1 (Single Elimination)');
    console.log('  - PUBLISHED: 3 (1 Swiss, 1 Hybrid, 1 Single Elimination)');
    console.log('  - ONGOING: 1 (Hybrid)');
    console.log('  - COMPLETED: 1 (Single Elimination)');
    console.log('\n🔐 Test accounts:');
    console.log('- Organizer: organizer@test.com / password123');
    console.log('- Admin: admin@test.com / password123');
    console.log('- Players: player1@test.com to player15@test.com / password123');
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
import { prisma } from '../config/database';
import { TournamentStatus, TournamentPlayType, TournamentFormat, ParticipantRole, ParticipantStatus, DeckFormat, UserRole, TournamentStructure, MatchFormat } from '@prisma/client';
import bcrypt from 'bcrypt';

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
  await prisma.tournamentDeckCard.deleteMany();
  await prisma.tournamentDeck.deleteMany();
  await prisma.tournamentParticipant.deleteMany();
  await prisma.tournament.deleteMany();

  // Create test users
  console.log('👥 Creating test users...');
  const password = await bcrypt.hash('password123', 10);

  // Tournament organizer (main user)
  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@test.com' },
    update: {},
    create: {
      email: 'organizer@test.com',
      username: 'TournamentOrganizer',
      password,
      role: UserRole.USER,
      preferredLanguage: 'fr',
    },
  });

  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      email: 'admin@test.com',
      username: 'AdminUser',
      password,
      role: UserRole.ADMIN,
      preferredLanguage: 'fr',
    },
  });

  // Create 250 player users (for large tournaments)
  const players = [];
  for (let i = 1; i <= 250; i++) {
    const player = await prisma.user.upsert({
      where: { email: `player${i}@test.com` },
      update: {},
      create: {
        email: `player${i}@test.com`,
        username: `Player${i}`,
        password,
        role: UserRole.USER,
        preferredLanguage: 'fr',
      },
    });
    players.push(player);
  }

  // Create judges
  const judges = [];
  for (let i = 1; i <= 3; i++) {
    const judge = await prisma.user.upsert({
      where: { email: `judge${i}@test.com` },
      update: {},
      create: {
        email: `judge${i}@test.com`,
        username: `Judge${i}`,
        password,
        role: UserRole.USER,
        preferredLanguage: 'fr',
      },
    });
    judges.push(judge);
  }

  // Create streamers
  const streamers = [];
  for (let i = 1; i <= 2; i++) {
    const streamer = await prisma.user.upsert({
      where: { email: `streamer${i}@test.com` },
      update: {},
      create: {
        email: `streamer${i}@test.com`,
        username: `Streamer${i}`,
        password,
        role: UserRole.USER,
        preferredLanguage: 'fr',
      },
    });
    streamers.push(streamer);
  }

  console.log(`✅ Created ${players.length} players, ${judges.length} judges, ${streamers.length} streamers`);

  // Get some existing cards for decks
  const cards = await prisma.card.findMany({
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
    const coreDeck = await prisma.deck.create({
      data: {
        userId: player.id,
        name: `${player.username}'s CORE Deck`,
        format: DeckFormat.CORE,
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
    const infinityDeck = await prisma.deck.create({
      data: {
        userId: player.id,
        name: `${player.username}'s INFINITY Deck`,
        format: DeckFormat.INFINITY,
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
  async function createTournamentDeckSnapshot(deckId: string) {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: true,
      },
    });

    if (!deck) throw new Error('Deck not found');

    return await prisma.tournamentDeck.create({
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
  const draftT1 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] SE 8 Slots BO3 CORE Sans Deck',
      startDate: new Date('2025-12-01T10:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Paris, France',
      description: '<p>Tournoi brouillon - Single Elimination 8 joueurs</p>',
      maxPlayers: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: false,
      isPublic: false,
      status: TournamentStatus.DRAFT,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: false,
      thirdPlaceMatch: true,
      roundDurationMinutes: 50,
    },
  });

  // DRAFT 2: Swiss 16 joueurs BO1 INFINITY avec deck requis
  const draftT2 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] Swiss 16 Slots BO1 INFINITY Avec Deck',
      startDate: new Date('2025-12-05T14:00:00Z'),
      playType: TournamentPlayType.REMOTE,
      location: 'Discord',
      description: '<p>Tournoi brouillon - Swiss INFINITY avec enregistrement de deck obligatoire</p>',
      maxPlayers: 16,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.DRAFT,
      creatorId: admin.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SWISS,
      numberOfRounds: 4,
      matchFormat: MatchFormat.BO1,
      requireDeckRegistration: true,
      roundDurationMinutes: 40,
    },
  });

  // DRAFT 3: Hybrid 32 joueurs BO3 CORE
  const draftT3 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] Hybrid 32 Slots BO3 CORE',
      startDate: new Date('2025-12-10T09:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Lyon, France',
      description: '<p>Tournoi brouillon - Hybrid 32 joueurs</p>',
      maxPlayers: 32,
      format: TournamentFormat.CORE,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.DRAFT,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.HYBRID,
      numberOfRounds: 5,
      matchFormat: MatchFormat.BO3,
      topCutSize: 8,
      topCutMatchFormat: MatchFormat.BO5,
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
  const pubNoPartT1 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] SE 8 Slots BO1 CORE - Inscriptions Ouvertes',
      startDate: new Date('2025-11-20T10:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Bordeaux, France',
      description: '<p>Tournoi Single Elimination BO1 - Aucune inscription pour le moment</p>',
      maxPlayers: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO1,
      requireDeckRegistration: false,
      thirdPlaceMatch: false,
      roundDurationMinutes: 30,
    },
  });

  // PUB NO PART 2: Swiss 16 BO3 INFINITY avec deck
  const pubNoPartT2 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] Swiss 16 Slots BO3 INFINITY - Deck Requis',
      startDate: new Date('2025-11-22T14:00:00Z'),
      playType: TournamentPlayType.REMOTE,
      location: 'Discord #tournoi',
      description: '<p>Tournoi Swiss INFINITY en ligne - Deck obligatoire !</p>',
      maxPlayers: 16,
      entryFee: 5,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SWISS,
      numberOfRounds: 4,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      roundDurationMinutes: 50,
    },
  });

  // ========================================
  // PUBLISHED TOURNAMENTS - Avec participants
  // ========================================

  console.log('👥 Creating PUBLISHED tournaments with participants...');

  // PUB WITH PART 1: Swiss 16 BO3 CORE avec 10 joueurs
  const pubWithT1 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] Swiss 16 Slots BO3 CORE - 10/16 inscrits',
      startDate: new Date('2025-11-25T14:00:00Z'),
      playType: TournamentPlayType.REMOTE,
      location: 'https://discord.gg/lorcana',
      description: '<p>Tournoi gratuit en ligne ! Il reste des places !</p>',
      maxPlayers: 16,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      tournamentOrganizerId: organizer.id,
      headJudgeId: judges[0].id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SWISS,
      numberOfRounds: 4,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: false,
      roundDurationMinutes: 50,
    },
  });

  // Add 10 approved players
  const pubWithT1CoreDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.CORE).slice(0, 10);
  for (let i = 0; i < pubWithT1CoreDecks.length; i++) {
    const playerDeck = pubWithT1CoreDecks[i];
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT1.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
      },
    });
  }

  // PUB WITH PART 2: SE 64 BO1 INFINITY GROS TOURNOI avec 40 joueurs approuvés
  const pubWithT2 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] SE 64 Slots BO1 INFINITY - GROS TOURNOI 40/64',
      startDate: new Date('2025-11-28T09:00:00Z'),
      endDate: new Date('2025-11-28T20:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Convention Center Paris, France',
      description: '<p>GROS TOURNOI Single Elimination 64 joueurs ! Format INFINITY, BO1 rapide</p><ul><li>PAF: 10€</li><li>Dotation: 500€</li><li>Stream live</li></ul>',
      maxPlayers: 64,
      entryFee: 10,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      tournamentOrganizerId: organizer.id,
      headJudgeId: judges[0].id,
      timezone: 'Europe/Paris',
      organizedBy: 'Lorcana France Championship',
      streamUrl: 'https://twitch.tv/lorcana_championship',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO1,
      requireDeckRegistration: true,
      thirdPlaceMatch: false,
      roundDurationMinutes: 35,
    },
  });

  // Add 40 approved players (INFINITY format)
  const pubWithT2InfinityDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.INFINITY).slice(0, 40);
  for (let i = 0; i < pubWithT2InfinityDecks.length; i++) {
    const playerDeck = pubWithT2InfinityDecks[i];
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT2.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
      },
    });
  }

  // Add judges and streamers
  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT2.id,
      userId: judges[1].id,
      role: ParticipantRole.JUDGE,
      status: ParticipantStatus.APPROVED,
    },
  });

  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT2.id,
      userId: judges[2].id,
      role: ParticipantRole.JUDGE,
      status: ParticipantStatus.APPROVED,
    },
  });

  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT2.id,
      userId: streamers[0].id,
      role: ParticipantRole.STREAMER,
      status: ParticipantStatus.APPROVED,
      streamUrl: 'https://twitch.tv/lorcana_championship',
    },
  });

  // PUB WITH PART 3: Hybrid 32 BO3 CORE avec 25 joueurs + 5 pending
  const pubWithT3 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] Hybrid 32 Slots BO3 CORE - 25 approuvés + 5 en attente',
      startDate: new Date('2025-11-30T09:00:00Z'),
      endDate: new Date('2025-11-30T18:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Marseille, France',
      description: '<p>Tournoi Hybrid CORE ! Swiss 5 rondes puis Top 8</p>',
      maxPlayers: 32,
      entryFee: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.HYBRID,
      numberOfRounds: 5,
      matchFormat: MatchFormat.BO3,
      topCutSize: 8,
      topCutMatchFormat: MatchFormat.BO5,
      requireDeckRegistration: true,
      thirdPlaceMatch: true,
      roundDurationMinutes: 55,
    },
  });

  // Add 25 approved players
  const pubWithT3ApprovedDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.CORE).slice(10, 35);
  for (let i = 0; i < pubWithT3ApprovedDecks.length; i++) {
    const playerDeck = pubWithT3ApprovedDecks[i];
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT3.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
      },
    });
  }

  // Add 5 pending players
  const pubWithT3PendingDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.CORE).slice(35, 40);
  for (let i = 0; i < pubWithT3PendingDecks.length; i++) {
    const playerDeck = pubWithT3PendingDecks[i];
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT3.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.PENDING,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
        notes: 'En attente de validation du paiement',
      },
    });
  }

  // PUB WITH PART 4: SE 32 BO3 INFINITY avec 32 joueurs COMPLET
  const pubWithT4 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] SE 32 Slots BO3 INFINITY - COMPLET 32/32',
      startDate: new Date('2025-12-02T10:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Nice, France',
      description: '<p>Tournoi COMPLET ! Liste d\'attente disponible</p>',
      maxPlayers: 32,
      entryFee: 12,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      thirdPlaceMatch: true,
      roundDurationMinutes: 50,
    },
  });

  // Add 32 approved players (FULL)
  const pubWithT4InfinityDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.INFINITY).slice(0, 32);
  for (let i = 0; i < pubWithT4InfinityDecks.length; i++) {
    const playerDeck = pubWithT4InfinityDecks[i];
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT4.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
      },
    });
  }

  // Add 3 waitlisted players
  const pubWithT4WaitlistDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.INFINITY).slice(32, 35);
  for (const playerDeck of pubWithT4WaitlistDecks) {
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT4.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.WAITLISTED,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
        notes: 'Sur liste d\'attente',
      },
    });
  }

  // ========================================
  // CHECK-IN PHASE TOURNAMENTS
  // ========================================

  console.log('✅ Creating CHECK-IN phase tournaments...');

  // Calculate a date that puts the tournament in check-in phase
  // Start date = 30 minutes from now, check-in started 60 minutes before = check-in is open
  const checkInStartDate = new Date(Date.now() + 30 * 60 * 1000); // 30 min from now

  // CHECK-IN 1: SE 8 slots WITHOUT deck registration
  const checkInT1 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] SE 8 Slots BO3 CORE - Sans Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.PHYSICAL,
      location: 'Toulouse, France',
      description: '<p>Tournoi en phase de check-in - Single Elimination sans deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: false,
      thirdPlaceMatch: true,
      roundDurationMinutes: 50,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players
  for (let i = 0; i < 5; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT1.id,
        userId: players[200 + i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
      },
    });
  }

  // CHECK-IN 2: SE 8 slots WITH deck registration
  const checkInT2 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] SE 8 Slots BO3 INFINITY - Avec Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.PHYSICAL,
      location: 'Strasbourg, France',
      description: '<p>Tournoi en phase de check-in - Single Elimination avec deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SINGLE_ELIMINATION,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      thirdPlaceMatch: true,
      roundDurationMinutes: 50,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players WITHOUT decks (they need to select during check-in)
  const checkInT2Players = players.slice(40, 45);
  for (let i = 0; i < checkInT2Players.length; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT2.id,
        userId: checkInT2Players[i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        // No deck - will be selected during check-in
      },
    });
  }

  // CHECK-IN 3: Swiss 8 slots WITHOUT deck registration
  const checkInT3 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] Swiss 8 Slots BO1 CORE - Sans Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.REMOTE,
      location: 'Discord #check-in-test',
      description: '<p>Tournoi en phase de check-in - Swiss sans deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SWISS,
      numberOfRounds: 3,
      matchFormat: MatchFormat.BO1,
      requireDeckRegistration: false,
      roundDurationMinutes: 30,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players
  for (let i = 0; i < 5; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT3.id,
        userId: players[205 + i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
      },
    });
  }

  // CHECK-IN 4: Swiss 8 slots WITH deck registration
  const checkInT4 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] Swiss 8 Slots BO3 INFINITY - Avec Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.REMOTE,
      location: 'Discord #check-in-deck',
      description: '<p>Tournoi en phase de check-in - Swiss avec deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.SWISS,
      numberOfRounds: 3,
      matchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      roundDurationMinutes: 50,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players WITHOUT decks (they need to select during check-in)
  const checkInT4Players = players.slice(45, 50);
  for (let i = 0; i < checkInT4Players.length; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT4.id,
        userId: checkInT4Players[i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        // No deck - will be selected during check-in
      },
    });
  }

  // CHECK-IN 5: Hybrid 8 slots WITHOUT deck registration
  const checkInT5 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] Hybrid 8 Slots BO1/BO3 CORE - Sans Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.PHYSICAL,
      location: 'Nantes, France',
      description: '<p>Tournoi en phase de check-in - Hybrid sans deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.CORE,
      proxiesAllowed: true,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.HYBRID,
      numberOfRounds: 2,
      matchFormat: MatchFormat.BO1,
      topCutSize: 4,
      topCutMatchFormat: MatchFormat.BO3,
      requireDeckRegistration: false,
      thirdPlaceMatch: true,
      roundDurationMinutes: 30,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players
  for (let i = 0; i < 5; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT5.id,
        userId: players[210 + i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
      },
    });
  }

  // CHECK-IN 6: Hybrid 8 slots WITH deck registration
  const checkInT6 = await prisma.tournament.create({
    data: {
      name: '[CHECK-IN] Hybrid 8 Slots BO1/BO3 INFINITY - Avec Deck',
      startDate: checkInStartDate,
      playType: TournamentPlayType.PHYSICAL,
      location: 'Lille, France',
      description: '<p>Tournoi en phase de check-in - Hybrid avec deck requis</p>',
      maxPlayers: 8,
      format: TournamentFormat.INFINITY,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: organizer.id,
      timezone: 'Europe/Paris',
      structure: TournamentStructure.HYBRID,
      numberOfRounds: 2,
      matchFormat: MatchFormat.BO1,
      topCutSize: 4,
      topCutMatchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      thirdPlaceMatch: true,
      roundDurationMinutes: 30,
      checkInEnabled: true,
      checkInStartMinutes: 60,
      checkInEndMinutes: 0,
    },
  });

  // Add 5 approved players WITHOUT decks (they need to select during check-in)
  const checkInT6Players = players.slice(50, 55);
  for (let i = 0; i < checkInT6Players.length; i++) {
    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: checkInT6.id,
        userId: checkInT6Players[i].id,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        // No deck - will be selected during check-in
      },
    });
  }

  // PUB WITH PART 5: Hybrid 256 BO1/BO3 CORE avec 200 joueurs - GROS TOURNOI
  const pubWithT5 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] Hybrid 256 Slots BO1/BO3 CORE - CHAMPIONNAT 200/256',
      startDate: new Date('2025-12-15T08:00:00Z'),
      endDate: new Date('2025-12-15T22:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Palais des Congrès, Paris, France',
      description: '<p><strong>CHAMPIONNAT RÉGIONAL LORCANA</strong></p><ul><li>Format: CORE</li><li>Structure: Swiss 8 rondes + Top Cut 16</li><li>Rondes Suisses: BO1</li><li>Playoffs: BO3</li><li>Decklist OBLIGATOIRE</li><li>PAF: 20€</li><li>Dotation: 2000€</li><li>Stream officiel</li></ul><p>Un événement majeur avec 256 places disponibles !</p>',
      maxPlayers: 256,
      entryFee: 20,
      format: TournamentFormat.CORE,
      proxiesAllowed: false,
      isPublic: true,
      status: TournamentStatus.PUBLISHED,
      creatorId: admin.id,
      tournamentOrganizerId: organizer.id,
      headJudgeId: judges[0].id,
      timezone: 'Europe/Paris',
      organizedBy: 'Lorcana France Championship Series',
      streamUrl: 'https://twitch.tv/lorcana_championship',
      structure: TournamentStructure.HYBRID,
      numberOfRounds: 8,
      matchFormat: MatchFormat.BO1,
      topCutSize: 16,
      topCutMatchFormat: MatchFormat.BO3,
      requireDeckRegistration: true,
      thirdPlaceMatch: true,
      roundDurationMinutes: 45,
    },
  });

  // Add 200 approved players with decks (CORE format)
  const pubWithT5CoreDecks = playerDecks.filter(pd => pd.deck.format === DeckFormat.CORE).slice(0, 200);
  for (let i = 0; i < pubWithT5CoreDecks.length; i++) {
    const playerDeck = pubWithT5CoreDecks[i];
    const tournamentDeck = await createTournamentDeckSnapshot(playerDeck.deck.id);

    await prisma.tournamentParticipant.create({
      data: {
        tournamentId: pubWithT5.id,
        userId: playerDeck.playerId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: i + 1,
        deckId: playerDeck.deck.id,
        tournamentDeckId: tournamentDeck.id,
      },
    });
  }

  // Add additional judges for large event
  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT5.id,
      userId: judges[1].id,
      role: ParticipantRole.JUDGE,
      status: ParticipantStatus.APPROVED,
    },
  });

  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT5.id,
      userId: judges[2].id,
      role: ParticipantRole.JUDGE,
      status: ParticipantStatus.APPROVED,
    },
  });

  // Add streamer
  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT5.id,
      userId: streamers[0].id,
      role: ParticipantRole.STREAMER,
      status: ParticipantStatus.APPROVED,
      streamUrl: 'https://twitch.tv/lorcana_championship',
    },
  });

  await prisma.tournamentParticipant.create({
    data: {
      tournamentId: pubWithT5.id,
      userId: streamers[1].id,
      role: ParticipantRole.STREAMER,
      status: ParticipantStatus.APPROVED,
      streamUrl: 'https://twitch.tv/lorcana_fr',
    },
  });

  console.log('✨ Tournament fixtures completed!');
  console.log('\n📊 Summary:');
  console.log(`- Users created: ${players.length + judges.length + streamers.length + 2}`);
  console.log(`- Tournaments created: 17`);
  console.log('  - DRAFT: 3 (SE, Swiss, Hybrid)');
  console.log('  - PUBLISHED without participants: 2');
  console.log('  - PUBLISHED with participants: 6');
  console.log('    • 10/16 players Swiss');
  console.log('    • 40/64 players SE');
  console.log('    • 25+5 players Hybrid (25 approved, 5 pending)');
  console.log('    • 32/32 players SE (FULL + waitlist)');
  console.log('    • 200/256 players Hybrid CHAMPIONSHIP (BO1 Swiss, BO3 Playoffs)');
  console.log('  - CHECK-IN phase: 6 (each with 5 players)');
  console.log('    • SE 8 slots: Sans Deck + Avec Deck');
  console.log('    • Swiss 8 slots: Sans Deck + Avec Deck');
  console.log('    • Hybrid 8 slots: Sans Deck + Avec Deck');
  console.log('\n🎯 Tournament configurations:');
  console.log('  - Structures: SE, Swiss, Hybrid');
  console.log('  - Formats: CORE, INFINITY');
  console.log('  - Match formats: BO1, BO3, BO5');
  console.log('  - Sizes: 8, 16, 32, 64, 256 slots');
  console.log('  - Deck registration: Required and Optional');
  console.log('  - Check-in: Enabled with 60min window');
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
    await prisma.$disconnect();
  });

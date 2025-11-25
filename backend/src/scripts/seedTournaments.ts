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

  const tournamentBannerUrl = 'https://i.imgur.com/FP33q8b.jpeg';

  // DRAFT 1: SE 8 joueurs BO3 CORE sans deck requis
  const draftT1 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] SE 8 Slots BO3 CORE Sans Deck',
      startDate: new Date('2025-12-01T10:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Paris, France',
      description: `<h2>Tournoi Single Elimination - 8 Joueurs</h2>
<p>Bienvenue à ce tournoi intimiste en format <strong>Single Elimination</strong> ! Un format intense où chaque match compte.</p>
<h3>Informations pratiques</h3>
<ul>
  <li><strong>Format :</strong> CORE - Toutes les cartes du set de base sont autorisées</li>
  <li><strong>Structure :</strong> Élimination directe en Best of 3</li>
  <li><strong>Durée estimée :</strong> 3-4 heures</li>
  <li><strong>Deck requis :</strong> Non - Venez avec le deck de votre choix</li>
</ul>
<h3>Déroulement</h3>
<p>Les matchs se jouent en <strong>BO3</strong> (Best of 3). Une défaite et vous êtes éliminé ! Un match pour la 3ème place sera organisé.</p>
<p><em>Ce tournoi est actuellement en brouillon et n'est pas encore ouvert aux inscriptions.</em></p>`,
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
      imageUrl: tournamentBannerUrl,
    },
  });

  // DRAFT 2: Swiss 16 joueurs BO1 INFINITY avec deck requis
  const draftT2 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] Swiss 16 Slots BO1 INFINITY Avec Deck',
      startDate: new Date('2025-12-05T14:00:00Z'),
      playType: TournamentPlayType.REMOTE,
      location: 'Discord',
      description: `<h2>Tournoi Swiss en ligne - Format INFINITY</h2>
<p>Rejoignez-nous pour ce tournoi en ligne sur <strong>Discord</strong> ! Le format INFINITY permet d'utiliser toutes les cartes jamais sorties.</p>
<h3>Informations clés</h3>
<ul>
  <li><strong>Format :</strong> INFINITY - Toutes les cartes sont légales</li>
  <li><strong>Structure :</strong> Swiss en 4 rondes, matchs en BO1</li>
  <li><strong>Proxies :</strong> Autorisés pour ce tournoi</li>
  <li><strong>Deck requis :</strong> Oui - Enregistrez votre deck à l'inscription</li>
</ul>
<h3>Comment participer ?</h3>
<p>Rejoignez notre serveur Discord et inscrivez-vous avec votre decklist. Les rondes durent <strong>40 minutes</strong> maximum.</p>
<blockquote>Le classement final sera déterminé par les points de match et les tie-breakers standards.</blockquote>
<p><em>Ce tournoi est actuellement en brouillon.</em></p>`,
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
      imageUrl: tournamentBannerUrl,
    },
  });

  // DRAFT 3: Hybrid 32 joueurs BO3 CORE
  const draftT3 = await prisma.tournament.create({
    data: {
      name: '[DRAFT] Hybrid 32 Slots BO3 CORE',
      startDate: new Date('2025-12-10T09:00:00Z'),
      playType: TournamentPlayType.PHYSICAL,
      location: 'Lyon, France',
      description: `<h2>Grand Tournoi Hybrid - 32 Joueurs</h2>
<p>Un tournoi d'envergure combinant le meilleur des deux mondes : <strong>phases de poules Swiss</strong> suivies d'un <strong>Top 8 en élimination directe</strong> !</p>
<h3>Structure du tournoi</h3>
<ul>
  <li><strong>Phase Swiss :</strong> 5 rondes en BO3 (55 min/ronde)</li>
  <li><strong>Top Cut :</strong> Les 8 meilleurs s'affrontent en BO5</li>
  <li><strong>Match 3ème place :</strong> Oui</li>
</ul>
<h3>Règlement</h3>
<ul>
  <li><strong>Format :</strong> CORE uniquement</li>
  <li><strong>Proxies :</strong> Non autorisés</li>
  <li><strong>Deck requis :</strong> Oui - Decklist obligatoire à l'inscription</li>
</ul>
<h3>Lieu</h3>
<p>Le tournoi se tiendra à <strong>Lyon</strong>. L'adresse exacte sera communiquée aux participants inscrits.</p>
<p><em>Ce tournoi est en cours de préparation. Restez à l'écoute pour l'ouverture des inscriptions !</em></p>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Express - Single Elimination BO1</h2>
<p>Un tournoi rapide et intense pour les joueurs qui aiment l'adrénaline ! Chaque match se joue en <strong>une seule partie</strong>.</p>
<h3>Pourquoi participer ?</h3>
<ul>
  <li><strong>Rapide :</strong> Format BO1, tournoi terminé en 2-3 heures</li>
  <li><strong>Accessible :</strong> Proxies autorisés, pas de deck requis à l'avance</li>
  <li><strong>Gratuit :</strong> Aucun frais d'inscription</li>
</ul>
<h3>Format</h3>
<p>Format <strong>CORE</strong> - Seules les cartes du set de base sont autorisées. Parfait pour les débutants comme pour les joueurs expérimentés !</p>
<h3>Lieu</h3>
<p>Rendez-vous à <strong>Bordeaux</strong> pour cette compétition conviviale. Venez nombreux !</p>
<p><strong>Les inscriptions sont ouvertes - Soyez les premiers à vous inscrire !</strong></p>`,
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
      imageUrl: tournamentBannerUrl,
    },
  });

  // PUB NO PART 2: Swiss 16 BO3 INFINITY avec deck
  const pubNoPartT2 = await prisma.tournament.create({
    data: {
      name: '[PUBLISHED] Swiss 16 Slots BO3 INFINITY - Deck Requis',
      startDate: new Date('2025-11-22T14:00:00Z'),
      playType: TournamentPlayType.REMOTE,
      location: 'Discord #tournoi',
      description: `<h2>Tournoi Swiss INFINITY en ligne</h2>
<p>Participez à ce tournoi compétitif depuis chez vous ! Le format <strong>INFINITY</strong> permet de jouer avec l'intégralité des cartes disponibles.</p>
<h3>Détails du tournoi</h3>
<ul>
  <li><strong>PAF :</strong> 5€ - Paiement via PayPal avant le début</li>
  <li><strong>Format :</strong> INFINITY (toutes les cartes légales)</li>
  <li><strong>Structure :</strong> 4 rondes Swiss en BO3</li>
  <li><strong>Durée des rondes :</strong> 50 minutes</li>
</ul>
<h3>Inscription</h3>
<p>L'enregistrement de votre <strong>decklist est obligatoire</strong> lors de l'inscription. Les proxies sont autorisés pour ce tournoi en ligne.</p>
<h3>Récompenses</h3>
<p>Les dotations seront annoncées en fonction du nombre de participants. Minimum garanti pour le Top 3 !</p>
<blockquote>Rejoignez le canal <strong>#tournoi</strong> sur Discord pour plus d'informations.</blockquote>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Communautaire Gratuit</h2>
<p>Un tournoi <strong>100% gratuit</strong> pour toute la communauté ! Que vous soyez débutant ou expert, venez vous amuser et rencontrer d'autres joueurs.</p>
<h3>Informations</h3>
<ul>
  <li><strong>Gratuit :</strong> Aucun frais d'inscription</li>
  <li><strong>Format :</strong> CORE</li>
  <li><strong>Structure :</strong> Swiss 4 rondes en BO3</li>
  <li><strong>Deck requis :</strong> Non - Jouez avec ce que vous voulez</li>
</ul>
<h3>Comment rejoindre ?</h3>
<p>Rendez-vous sur notre <strong>Discord</strong> et inscrivez-vous ! Les matchs se dérouleront en ligne via Tabletop Simulator ou webcam.</p>
<h3>Ambiance</h3>
<p>L'objectif est avant tout de passer un bon moment. Proxies autorisés, ambiance détendue, et des lots surprises pour les participants !</p>
<p><strong>Il reste encore des places - Inscrivez-vous vite !</strong></p>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>LORCANA CHAMPIONSHIP - Grand Tournoi 64 Joueurs</h2>
<p>Le plus grand tournoi de la saison arrive ! <strong>64 joueurs</strong> s'affronteront dans un format Single Elimination palpitant.</p>
<h3>Informations Essentielles</h3>
<ul>
  <li><strong>PAF :</strong> 10€</li>
  <li><strong>Dotation totale :</strong> 500€ de lots</li>
  <li><strong>Format :</strong> INFINITY</li>
  <li><strong>Structure :</strong> Single Elimination en BO1</li>
</ul>
<h3>Répartition des lots</h3>
<ul>
  <li><strong>1er :</strong> 200€ + Trophée + Playmat exclusif</li>
  <li><strong>2ème :</strong> 150€ + Playmat exclusif</li>
  <li><strong>3-4ème :</strong> 75€ chacun</li>
</ul>
<h3>Stream Live</h3>
<p>Suivez l'événement en direct sur <strong>Twitch</strong> ! Commentaires en français, feature matches, et interviews des joueurs.</p>
<h3>Lieu</h3>
<p><strong>Convention Center Paris</strong> - Accès facile en transports en commun. Restauration sur place disponible.</p>
<blockquote>Attention : Les proxies ne sont PAS autorisés pour cet événement officiel. Decklist obligatoire !</blockquote>`,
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
      checkInEnabled: false,
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Hybrid Marseille - Swiss + Top 8</h2>
<p>Venez affronter les meilleurs joueurs de la région dans ce tournoi au format <strong>Hybrid</strong> combinant Swiss et élimination directe !</p>
<h3>Programme de la journée</h3>
<ul>
  <li><strong>9h00 :</strong> Accueil et vérification des decklists</li>
  <li><strong>9h30 :</strong> Début des rondes Swiss (5 rondes)</li>
  <li><strong>15h00 :</strong> Pause déjeuner</li>
  <li><strong>15h30 :</strong> Top 8 en élimination directe</li>
  <li><strong>18h00 :</strong> Finale et remise des prix</li>
</ul>
<h3>Format & Structure</h3>
<ul>
  <li><strong>Format :</strong> CORE</li>
  <li><strong>Swiss :</strong> 5 rondes en BO3 (55 min/ronde)</li>
  <li><strong>Top 8 :</strong> BO5 avec match pour la 3ème place</li>
  <li><strong>PAF :</strong> 8€</li>
</ul>
<h3>Inscription</h3>
<p>La <strong>decklist est obligatoire</strong> et doit être soumise avant le tournoi. Les proxies sont autorisés (qualité requise).</p>
<p><em>Lieu exact communiqué par email aux inscrits.</em></p>`,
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
      checkInEnabled: false,
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Côte d'Azur - COMPLET</h2>
<p><strong>ATTENTION : Ce tournoi est complet !</strong> Vous pouvez vous inscrire sur liste d'attente.</p>
<h3>À propos du tournoi</h3>
<p>Un tournoi très attendu à <strong>Nice</strong> qui a fait le plein en quelques heures ! Format <strong>Single Elimination</strong> intense en BO3.</p>
<h3>Détails</h3>
<ul>
  <li><strong>Format :</strong> INFINITY</li>
  <li><strong>Structure :</strong> Single Elimination BO3</li>
  <li><strong>PAF :</strong> 12€</li>
  <li><strong>Match 3ème place :</strong> Oui</li>
</ul>
<h3>Liste d'attente</h3>
<p>Si vous souhaitez participer, inscrivez-vous sur la <strong>liste d'attente</strong>. En cas de désistement, les joueurs seront contactés par ordre d'inscription.</p>
<h3>Règlement strict</h3>
<ul>
  <li>Decklist obligatoire et vérifiée</li>
  <li>Proxies NON autorisés</li>
  <li>Retard = Game Loss</li>
</ul>
<blockquote>Merci pour votre engouement ! Rendez-vous au prochain événement.</blockquote>`,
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
      checkInEnabled: false,
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Express Toulouse - Check-in Ouvert !</h2>
<p><strong>Le check-in est maintenant ouvert !</strong> Confirmez votre présence pour participer.</p>
<h3>Rappel du format</h3>
<ul>
  <li><strong>Format :</strong> CORE</li>
  <li><strong>Structure :</strong> Single Elimination BO3</li>
  <li><strong>Proxies :</strong> Autorisés</li>
  <li><strong>Deck requis :</strong> Non</li>
</ul>
<h3>Comment faire son check-in ?</h3>
<p>Cliquez sur le bouton "Check-in" sur cette page. Vous avez jusqu'au début du tournoi pour confirmer votre présence.</p>
<h3>Important</h3>
<p>Les joueurs qui n'auront pas fait leur check-in seront <strong>retirés du tournoi</strong> et leur place sera libérée.</p>
<p><em>Rendez-vous à Toulouse ! L'adresse exacte est dans vos emails.</em></p>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Strasbourg INFINITY - Check-in Ouvert !</h2>
<p><strong>Phase de check-in en cours !</strong> N'oubliez pas de sélectionner votre deck.</p>
<h3>Format du tournoi</h3>
<ul>
  <li><strong>Format :</strong> INFINITY</li>
  <li><strong>Structure :</strong> Single Elimination BO3</li>
  <li><strong>Proxies :</strong> Non autorisés</li>
  <li><strong>Deck requis :</strong> Oui - À sélectionner lors du check-in</li>
</ul>
<h3>Procédure de check-in</h3>
<ol>
  <li>Cliquez sur "Check-in"</li>
  <li>Sélectionnez le deck que vous souhaitez jouer</li>
  <li>Confirmez votre inscription</li>
</ol>
<h3>Attention</h3>
<p>Votre deck sera <strong>verrouillé</strong> après le check-in. Assurez-vous de choisir le bon deck !</p>
<blockquote>Les joueurs sans deck enregistré ne pourront pas participer.</blockquote>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Swiss Online - Check-in Ouvert</h2>
<p><strong>Le check-in est ouvert !</strong> Tournoi rapide en ligne, parfait pour une soirée gaming.</p>
<h3>Informations</h3>
<ul>
  <li><strong>Format :</strong> CORE</li>
  <li><strong>Structure :</strong> Swiss 3 rondes en BO1</li>
  <li><strong>Durée :</strong> ~2 heures</li>
  <li><strong>Proxies :</strong> Autorisés</li>
</ul>
<h3>Comment participer ?</h3>
<p>Faites votre check-in puis rejoignez le canal <strong>#check-in-test</strong> sur Discord. Les appairages seront postés là-bas.</p>
<h3>Règles du BO1</h3>
<p>En Best of 1, chaque partie compte ! Pas de sideboard, pas de deuxième chance. Soyez prêts dès le départ.</p>
<p><em>Bonne chance à tous les participants !</em></p>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Swiss INFINITY Online - Check-in</h2>
<p><strong>Check-in en cours !</strong> Sélectionnez votre deck INFINITY pour ce tournoi compétitif.</p>
<h3>Format</h3>
<ul>
  <li><strong>Format :</strong> INFINITY (toutes les cartes)</li>
  <li><strong>Structure :</strong> Swiss 3 rondes en BO3</li>
  <li><strong>Durée des rondes :</strong> 50 minutes</li>
  <li><strong>Proxies :</strong> Non autorisés</li>
</ul>
<h3>Check-in avec deck</h3>
<p>Lors du check-in, vous devez <strong>sélectionner un deck INFINITY</strong> depuis votre collection. Ce deck sera utilisé pour tout le tournoi.</p>
<h3>Prérequis</h3>
<ul>
  <li>Avoir un deck INFINITY valide dans votre collection</li>
  <li>Être disponible pour ~3 heures</li>
  <li>Avoir Discord installé</li>
</ul>
<blockquote>Canal Discord : #check-in-deck</blockquote>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Mini Tournoi Hybrid Nantes - Check-in</h2>
<p><strong>Le check-in est ouvert !</strong> Un format Hybrid compact pour une après-midi de jeu intense.</p>
<h3>Structure unique</h3>
<ul>
  <li><strong>Phase Swiss :</strong> 2 rondes en BO1 (30 min)</li>
  <li><strong>Top 4 :</strong> Demi-finales et finale en BO3</li>
  <li><strong>Match 3ème place :</strong> Oui</li>
</ul>
<h3>Pourquoi ce format ?</h3>
<p>Le format Hybrid 8 joueurs permet de combiner l'équité du Swiss avec l'excitation de l'élimination directe, le tout en seulement quelques heures !</p>
<h3>Informations pratiques</h3>
<ul>
  <li><strong>Format :</strong> CORE</li>
  <li><strong>Proxies :</strong> Autorisés</li>
  <li><strong>Lieu :</strong> Nantes - Adresse dans vos emails</li>
</ul>
<p><em>Faites votre check-in pour confirmer votre place !</em></p>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h2>Tournoi Hybrid Lille INFINITY - Check-in</h2>
<p><strong>Check-in ouvert !</strong> Sélectionnez votre deck et préparez-vous pour ce Hybrid compétitif.</p>
<h3>Format Hybrid</h3>
<ul>
  <li><strong>Swiss :</strong> 2 rondes en BO1</li>
  <li><strong>Top 4 :</strong> BO3 avec match 3ème place</li>
  <li><strong>Format :</strong> INFINITY</li>
</ul>
<h3>Sélection du deck</h3>
<p>Au moment du check-in, choisissez votre deck INFINITY. <strong>Attention :</strong> les proxies ne sont pas autorisés !</p>
<h3>Déroulement</h3>
<ol>
  <li>Check-in + sélection du deck</li>
  <li>2 rondes Swiss rapides</li>
  <li>Les 4 meilleurs avancent au Top Cut</li>
  <li>Demi-finales puis Finale en BO3</li>
</ol>
<h3>Lieu</h3>
<p>Le tournoi se déroule à <strong>Lille</strong>. Consultez vos emails pour l'adresse exacte.</p>
<blockquote>Bonne chance à tous les participants !</blockquote>`,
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
      imageUrl: tournamentBannerUrl,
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
      description: `<h1>CHAMPIONNAT RÉGIONAL LORCANA 2025</h1>
<p>L'événement majeur de la saison ! <strong>256 joueurs</strong> s'affronteront pour le titre de Champion Régional et une dotation exceptionnelle.</p>
<h2>Dotation : 2000€</h2>
<ul>
  <li><strong>1er :</strong> 600€ + Qualification Nationale + Trophée + Playmat exclusif</li>
  <li><strong>2ème :</strong> 400€ + Playmat exclusif</li>
  <li><strong>3-4ème :</strong> 200€ chacun + Boosters</li>
  <li><strong>5-8ème :</strong> 100€ chacun</li>
  <li><strong>9-16ème :</strong> 25€ en bons d'achat</li>
</ul>
<h2>Structure du tournoi</h2>
<h3>Phase Swiss (8 rondes)</h3>
<ul>
  <li>Matchs en <strong>Best of 1</strong></li>
  <li>45 minutes par ronde</li>
  <li>Les 16 meilleurs avancent au Top Cut</li>
</ul>
<h3>Top Cut (16 joueurs)</h3>
<ul>
  <li>Matchs en <strong>Best of 3</strong></li>
  <li>Match pour la 3ème place</li>
  <li>Feature matches streamés</li>
</ul>
<h2>Informations pratiques</h2>
<ul>
  <li><strong>Date :</strong> 15 Décembre 2025</li>
  <li><strong>Lieu :</strong> Palais des Congrès, Paris</li>
  <li><strong>Horaires :</strong> 8h00 - 22h00</li>
  <li><strong>PAF :</strong> 20€</li>
</ul>
<h2>Règlement</h2>
<ul>
  <li><strong>Format :</strong> CORE uniquement</li>
  <li><strong>Decklist :</strong> OBLIGATOIRE - À soumettre 48h avant</li>
  <li><strong>Proxies :</strong> INTERDITS</li>
  <li><strong>Check-in :</strong> Obligatoire le jour J</li>
</ul>
<h2>Stream Officiel</h2>
<p>Suivez l'intégralité de l'événement en direct sur <strong>Twitch</strong> avec commentaires en français, interviews, et deck techs !</p>
<blockquote>Organisé par Lorcana France Championship Series - Un événement à ne pas manquer !</blockquote>`,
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
      checkInEnabled: false,
      imageUrl: tournamentBannerUrl,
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

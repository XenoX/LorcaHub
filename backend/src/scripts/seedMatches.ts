import { prisma } from '../config/database';
import { TournamentMatchStatus, MatchResultType } from '@prisma/client';
import { TournamentStandingsService } from '../services/tournament/TournamentStandingsService';

async function seedMatches() {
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

  console.log('🎯 Starting match fixtures...');

  // Find the ONGOING tournament
  const ongoingTournament = await prisma.tournament.findFirst({
    where: {
      status: 'ONGOING',
      name: { contains: 'en Cours' },
    },
    include: {
      participants: {
        where: {
          role: 'PLAYER',
          status: 'APPROVED',
        },
        include: {
          user: true,
        },
        orderBy: {
          approvalOrder: 'asc',
        },
      },
    },
  });

  if (!ongoingTournament) {
    console.error('❌ No ONGOING tournament found. Please run seedTournaments.ts first.');
    process.exit(1);
  }

  console.log(`✅ Found tournament: ${ongoingTournament.name}`);
  console.log(`   Players: ${ongoingTournament.participants.length}`);

  // Clean existing rounds and matches for this tournament
  console.log('🧹 Cleaning existing matches and rounds...');
  await prisma.tournamentMatch.deleteMany({
    where: { tournamentId: ongoingTournament.id },
  });
  await prisma.tournamentRound.deleteMany({
    where: { tournamentId: ongoingTournament.id },
  });
  await prisma.tournamentStanding.deleteMany({
    where: { tournamentId: ongoingTournament.id },
  });

  // Initialize standings
  console.log('📊 Initializing standings...');
  await TournamentStandingsService.initializeStandings(ongoingTournament.id);

  const players = ongoingTournament.participants.map(p => p.user);

  if (players.length < 8) {
    console.error('❌ Not enough players. Need at least 8 players.');
    process.exit(1);
  }

  // ========================================
  // ROUND 1: COMPLETED (Tous les matchs terminés)
  // ========================================
  console.log('\n🎲 Creating Round 1 (COMPLETED)...');
  const round1 = await prisma.tournamentRound.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundNumber: 1,
      isPublished: true,
      publishedAt: new Date('2025-11-08T09:15:00Z'),
    },
  });

  // Match 1: Player 1 vs Player 2 - WIN_2_0
  const match1_1 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: 1,
      player1Id: players[0].id,
      player2Id: players[1].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[0].id,
      resultType: MatchResultType.WIN_2_0,
      reportedById: players[0].id,
      reportedAt: new Date('2025-11-08T10:00:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_1.id);

  // Match 2: Player 3 vs Player 4 - WIN_2_1
  const match1_2 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: 2,
      player1Id: players[2].id,
      player2Id: players[3].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[3].id,
      resultType: MatchResultType.WIN_2_1,
      reportedById: players[3].id,
      reportedAt: new Date('2025-11-08T10:05:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_2.id);

  // Match 3: Player 5 vs Player 6 - DRAW
  const match1_3 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: 3,
      player1Id: players[4].id,
      player2Id: players[5].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: null,
      resultType: MatchResultType.DRAW,
      reportedById: players[4].id,
      reportedAt: new Date('2025-11-08T10:10:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_3.id);

  // Match 4: Player 7 vs Player 8 - WIN_2_0
  const match1_4 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: 4,
      player1Id: players[6].id,
      player2Id: players[7].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[7].id,
      resultType: MatchResultType.WIN_2_0,
      reportedById: players[7].id,
      reportedAt: new Date('2025-11-08T10:12:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_4.id);

  // Match 5: Player 9 vs Player 10 - WIN_1_0
  const match1_5 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: 5,
      player1Id: players[8].id,
      player2Id: players[9].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[8].id,
      resultType: MatchResultType.WIN_1_0,
      reportedById: players[8].id,
      reportedAt: new Date('2025-11-08T10:15:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_5.id);

  // Match 6: Player 11 BYE
  const match1_6 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round1.id,
      tableNumber: null,
      player1Id: players[10].id,
      player2Id: null,
      isBye: true,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[10].id,
      resultType: MatchResultType.BYE,
      reportedById: null,
      reportedAt: new Date('2025-11-08T09:15:00Z'),
      canBeOverridden: false,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match1_6.id);

  console.log('✅ Round 1 completed: 6 matches (5 regular + 1 bye)');

  // ========================================
  // ROUND 2: COMPLETED (Tous les matchs terminés, avec BO5)
  // ========================================
  console.log('\n🎲 Creating Round 2 (COMPLETED)...');
  const round2 = await prisma.tournamentRound.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundNumber: 2,
      isPublished: true,
      publishedAt: new Date('2025-11-08T11:00:00Z'),
    },
  });

  // Match 1: Player 1 vs Player 4 - WIN_3_0 (BO5)
  const match2_1 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: 1,
      player1Id: players[0].id,
      player2Id: players[3].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[0].id,
      resultType: MatchResultType.WIN_3_0,
      reportedById: players[0].id,
      reportedAt: new Date('2025-11-08T12:00:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_1.id);

  // Match 2: Player 8 vs Player 9 - WIN_3_2 (BO5)
  const match2_2 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: 2,
      player1Id: players[7].id,
      player2Id: players[8].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[7].id,
      resultType: MatchResultType.WIN_3_2,
      reportedById: players[7].id,
      reportedAt: new Date('2025-11-08T12:10:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_2.id);

  // Match 3: Player 11 vs Player 5 - WIN_3_1 (BO5)
  const match2_3 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: 3,
      player1Id: players[10].id,
      player2Id: players[4].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[10].id,
      resultType: MatchResultType.WIN_3_1,
      reportedById: players[10].id,
      reportedAt: new Date('2025-11-08T12:15:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_3.id);

  // Match 4: Player 6 vs Player 2 - WIN_2_1
  const match2_4 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: 4,
      player1Id: players[5].id,
      player2Id: players[1].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[5].id,
      resultType: MatchResultType.WIN_2_1,
      reportedById: players[5].id,
      reportedAt: new Date('2025-11-08T12:20:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_4.id);

  // Match 5: Player 3 vs Player 7 - WIN_2_0
  const match2_5 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: 5,
      player1Id: players[2].id,
      player2Id: players[6].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[2].id,
      resultType: MatchResultType.WIN_2_0,
      reportedById: players[2].id,
      reportedAt: new Date('2025-11-08T12:25:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_5.id);

  // Match 6: Player 10 BYE
  const match2_6 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round2.id,
      tableNumber: null,
      player1Id: players[9].id,
      player2Id: null,
      isBye: true,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[9].id,
      resultType: MatchResultType.BYE,
      reportedById: null,
      reportedAt: new Date('2025-11-08T11:00:00Z'),
      canBeOverridden: false,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match2_6.id);

  console.log('✅ Round 2 completed: 6 matches (3 BO5, 2 BO3, 1 bye)');

  // ========================================
  // ROUND 3: EN COURS (Certains matchs terminés, d'autres en attente)
  // ========================================
  console.log('\n🎲 Creating Round 3 (IN_PROGRESS)...');
  const round3 = await prisma.tournamentRound.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundNumber: 3,
      isPublished: true,
      publishedAt: new Date('2025-11-08T13:00:00Z'),
    },
  });

  // Match 1: Player 1 vs Player 8 - COMPLETED
  const match3_1 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: 1,
      player1Id: players[0].id,
      player2Id: players[7].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[0].id,
      resultType: MatchResultType.WIN_2_1,
      reportedById: players[0].id,
      reportedAt: new Date('2025-11-08T14:00:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match3_1.id);

  // Match 2: Player 11 vs Player 6 - COMPLETED
  const match3_2 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: 2,
      player1Id: players[10].id,
      player2Id: players[5].id,
      isBye: false,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[10].id,
      resultType: MatchResultType.WIN_2_0,
      reportedById: players[10].id,
      reportedAt: new Date('2025-11-08T14:05:00Z'),
      canBeOverridden: true,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match3_2.id);

  // Match 3: Player 3 vs Player 10 - IN_PROGRESS
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: 3,
      player1Id: players[2].id,
      player2Id: players[9].id,
      isBye: false,
      status: TournamentMatchStatus.IN_PROGRESS,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 4: Player 4 vs Player 5 - PENDING
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: 4,
      player1Id: players[3].id,
      player2Id: players[4].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 5: Player 9 vs Player 2 - PENDING
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: 5,
      player1Id: players[8].id,
      player2Id: players[1].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 6: Player 7 BYE
  const match3_6 = await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round3.id,
      tableNumber: null,
      player1Id: players[6].id,
      player2Id: null,
      isBye: true,
      status: TournamentMatchStatus.COMPLETED,
      winnerId: players[6].id,
      resultType: MatchResultType.BYE,
      reportedById: null,
      reportedAt: new Date('2025-11-08T13:00:00Z'),
      canBeOverridden: false,
    },
  });
  await TournamentStandingsService.updateStandingsForMatch(match3_6.id);

  console.log('✅ Round 3 in progress: 6 matches (3 completed, 1 in progress, 2 pending)');

  // ========================================
  // ROUND 4: BROUILLON (Non publié, tous les matchs en attente)
  // ========================================
  console.log('\n🎲 Creating Round 4 (DRAFT - not published)...');
  const round4 = await prisma.tournamentRound.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundNumber: 4,
      isPublished: false,
      publishedAt: null,
    },
  });

  // Match 1: Player 1 vs Player 11 - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: 1,
      player1Id: players[0].id,
      player2Id: players[10].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 2: Player 6 vs Player 3 - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: 2,
      player1Id: players[5].id,
      player2Id: players[2].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 3: Player 8 vs Player 7 - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: 3,
      player1Id: players[7].id,
      player2Id: players[6].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 4: Player 10 vs Player 4 - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: 4,
      player1Id: players[9].id,
      player2Id: players[3].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 5: Player 9 vs Player 5 - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: 5,
      player1Id: players[8].id,
      player2Id: players[4].id,
      isBye: false,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  // Match 6: Player 2 BYE - PENDING (Draft)
  await prisma.tournamentMatch.create({
    data: {
      tournamentId: ongoingTournament.id,
      roundId: round4.id,
      tableNumber: null,
      player1Id: players[1].id,
      player2Id: null,
      isBye: true,
      status: TournamentMatchStatus.PENDING,
      winnerId: null,
      resultType: null,
      reportedById: null,
      reportedAt: null,
      canBeOverridden: false,
    },
  });

  console.log('✅ Round 4 created (DRAFT): 6 matches (all pending, not visible to players)');

  // Get final standings
  const standings = await TournamentStandingsService.getStandings(ongoingTournament.id);

  console.log('\n✨ Match fixtures completed!');
  console.log('\n📊 Summary:');
  console.log(`- Tournament: ${ongoingTournament.name}`);
  console.log(`- Structure: ${ongoingTournament.structure}`);
  console.log(`- Rounds created: 4 (2 completed, 1 in progress, 1 draft)`);
  console.log(`- Total matches: 24`);
  console.log('  - Round 1: 6 matches (all completed)');
  console.log('  - Round 2: 6 matches (all completed, including BO5)');
  console.log('  - Round 3: 6 matches (3 completed, 1 in progress, 2 pending)');
  console.log('  - Round 4: 6 matches (draft, not published)');
  console.log('\n🏆 Current Standings (Top 5):');
  standings.slice(0, 5).forEach((s, i) => {
    console.log(`${i + 1}. ${s.participant.user.username}: ${s.matchPoints} pts (${s.matchWins}-${s.matchLosses}-${s.matchDraws})`);
  });
  console.log('\n💡 You can now test the result reporting modal with:');
  console.log('   - Round 3 matches (in progress and pending)');
  console.log('   - Round 4 matches (draft, can be edited before publishing)');

  if (ongoingTournament.structure === 'HYBRID') {
    console.log('\n🏆 Hybrid Tournament:');
    console.log(`   - Swiss phase: ${ongoingTournament.numberOfRounds} rounds`);
    console.log(`   - Top Cut: Top ${ongoingTournament.topCutSize} elimination bracket`);
    console.log(`   - Top Cut format: ${ongoingTournament.topCutMatchFormat || ongoingTournament.matchFormat}`);
  }
}

seedMatches()
  .catch((e) => {
    console.error('❌ Error seeding matches:', e);
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

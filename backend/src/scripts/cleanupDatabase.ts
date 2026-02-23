import { PrismaClient, DuelRoomStatus, TournamentStatus } from '@prisma/client';

const prisma = new PrismaClient();

interface CleanupStats {
  duelGameStates: number;
  duelHistories: number;
  duelChatMessages: number;
  duelSpectators: number;
  teamInvites: number;
  tournamentActionHistories: number;
}

async function cleanupDatabase() {
  console.log('🧹 Starting database cleanup...\n');

  const stats: CleanupStats = {
    duelGameStates: 0,
    duelHistories: 0,
    duelChatMessages: 0,
    duelSpectators: 0,
    teamInvites: 0,
    tournamentActionHistories: 0,
  };

  try {
    // Get finished room IDs
    const finishedRooms = await prisma.duelRoom.findMany({
      where: {
        status: { in: [DuelRoomStatus.COMPLETED, DuelRoomStatus.ABANDONED] },
      },
      select: { id: true, status: true },
    });

    const finishedRoomIds = finishedRooms.map((r) => r.id);
    const abandonedRoomIds = finishedRooms.filter((r) => r.status === DuelRoomStatus.ABANDONED).map((r) => r.id);

    console.log(`Found ${finishedRoomIds.length} finished duel rooms (${abandonedRoomIds.length} abandoned)`);

    // 1. Delete DuelGameState for COMPLETED and ABANDONED duels
    console.log('\n📦 Cleaning DuelGameState for finished duels...');
    const gameStateResult = await prisma.duelGameState.deleteMany({
      where: { roomId: { in: finishedRoomIds } },
    });
    stats.duelGameStates = gameStateResult.count;
    console.log(`   Deleted ${stats.duelGameStates} DuelGameState rows`);

    // 2. Delete DuelHistory for ABANDONED duels only
    console.log('\n📜 Cleaning DuelHistory for abandoned duels...');
    const historyResult = await prisma.duelHistory.deleteMany({
      where: { roomId: { in: abandonedRoomIds } },
    });
    stats.duelHistories = historyResult.count;
    console.log(`   Deleted ${stats.duelHistories} DuelHistory rows`);

    // 3. Delete DuelChatMessage for COMPLETED and ABANDONED duels
    console.log('\n💬 Cleaning DuelChatMessage for finished duels...');
    const chatResult = await prisma.duelChatMessage.deleteMany({
      where: { roomId: { in: finishedRoomIds } },
    });
    stats.duelChatMessages = chatResult.count;
    console.log(`   Deleted ${stats.duelChatMessages} DuelChatMessage rows`);

    // 4. Delete DuelSpectator for COMPLETED and ABANDONED duels
    console.log('\n👀 Cleaning DuelSpectator for finished duels...');
    const spectatorResult = await prisma.duelSpectator.deleteMany({
      where: { roomId: { in: finishedRoomIds } },
    });
    stats.duelSpectators = spectatorResult.count;
    console.log(`   Deleted ${stats.duelSpectators} DuelSpectator rows`);

    // 5. Delete expired TeamInvites
    console.log('\n📨 Cleaning expired TeamInvites...');
    const inviteResult = await prisma.teamInvite.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    stats.teamInvites = inviteResult.count;
    console.log(`   Deleted ${stats.teamInvites} expired TeamInvite rows`);

    // 6. Delete TournamentActionHistory for tournaments completed more than 6 months ago
    console.log('\n🏆 Cleaning TournamentActionHistory for old completed tournaments...');
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const oldTournaments = await prisma.tournament.findMany({
      where: {
        status: TournamentStatus.COMPLETED,
        endDate: { lt: sixMonthsAgo },
      },
      select: { id: true },
    });

    if (oldTournaments.length > 0) {
      const oldTournamentIds = oldTournaments.map((t) => t.id);
      const tournamentHistoryResult = await prisma.tournamentActionHistory.deleteMany({
        where: { tournamentId: { in: oldTournamentIds } },
      });
      stats.tournamentActionHistories = tournamentHistoryResult.count;
      console.log(`   Deleted ${stats.tournamentActionHistories} TournamentActionHistory rows (from ${oldTournaments.length} tournaments older than 6 months)`);
    } else {
      console.log('   No old completed tournaments to clean');
    }

    // Summary
    const totalDeleted =
      stats.duelGameStates +
      stats.duelHistories +
      stats.duelChatMessages +
      stats.duelSpectators +
      stats.teamInvites +
      stats.tournamentActionHistories;

    console.log('\n' + '='.repeat(50));
    console.log('✨ Cleanup complete!');
    console.log(`   Total rows deleted: ${totalDeleted}`);
    console.log('');
    console.log('   Breakdown:');
    console.log(`   - DuelGameState:            ${stats.duelGameStates}`);
    console.log(`   - DuelHistory:              ${stats.duelHistories}`);
    console.log(`   - DuelChatMessage:          ${stats.duelChatMessages}`);
    console.log(`   - DuelSpectator:            ${stats.duelSpectators}`);
    console.log(`   - TeamInvite:               ${stats.teamInvites}`);
    console.log(`   - TournamentActionHistory:  ${stats.tournamentActionHistories}`);
    console.log('');
    console.log('💡 Run VACUUM FULL in PostgreSQL to reclaim disk space:');
    console.log('   docker exec -it lorcahub-postgres psql -U postgres -d lorcahub -c "VACUUM FULL;"');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupDatabase();

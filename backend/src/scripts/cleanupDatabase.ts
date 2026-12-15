import { PrismaClient, TournamentStatus } from '@prisma/client';

const prisma = new PrismaClient();

interface CleanupStats {
  teamInvites: number;
  tournamentActionHistories: number;
}

async function cleanupDatabase() {
  console.log('🧹 Starting database cleanup...\n');

  const stats: CleanupStats = {
    teamInvites: 0,
    tournamentActionHistories: 0,
  };

  try {
    // 1. Delete expired TeamInvites
    console.log('\n📨 Cleaning expired TeamInvites...');
    const inviteResult = await prisma.teamInvite.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    stats.teamInvites = inviteResult.count;
    console.log(`   Deleted ${stats.teamInvites} expired TeamInvite rows`);

    // 2. Delete TournamentActionHistory for tournaments completed more than 6 months ago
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
      stats.teamInvites +
      stats.tournamentActionHistories;

    console.log('\n' + '='.repeat(50));
    console.log('✨ Cleanup complete!');
    console.log(`   Total rows deleted: ${totalDeleted}`);
    console.log('');
    console.log('   Breakdown:');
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

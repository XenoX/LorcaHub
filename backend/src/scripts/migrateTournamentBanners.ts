#!/usr/bin/env tsx

import { prisma } from '../config/database';
import { getDefaultTournamentBanner } from '../utils/tournamentBanner';

/**
 * Migrates existing tournaments without an imageUrl to use the default banner
 * based on their start date and the current set at that time
 */
async function migrateTournamentBanners() {
  console.log('🖼️  Starting tournament banner migration...\n');

  try {
    // Get all tournaments without an imageUrl
    const tournaments = await prisma.tournament.findMany({
      where: {
        imageUrl: null,
      },
      select: {
        id: true,
        name: true,
        startDate: true,
      },
    });

    console.log(`📋 Found ${tournaments.length} tournaments without banner\n`);

    if (tournaments.length === 0) {
      console.log('✅ No tournaments to migrate');
      return;
    }

    let updatedCount = 0;

    for (const tournament of tournaments) {
      const defaultBanner = await getDefaultTournamentBanner(tournament.startDate);

      await prisma.tournament.update({
        where: { id: tournament.id },
        data: { imageUrl: defaultBanner },
      });

      console.log(`✅ Updated "${tournament.name}" -> ${defaultBanner}`);
      updatedCount++;
    }

    console.log(`\n🎉 Migration complete! Updated ${updatedCount} tournaments`);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

migrateTournamentBanners();

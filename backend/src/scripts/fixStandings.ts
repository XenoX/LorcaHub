import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tournamentId = 'cmhng3mks04ws2x9zt7bt6rfm';

  console.log('Creating missing standings...');

  // Get all approved players
  const participants = await prisma.tournamentParticipant.findMany({
    where: {
      tournamentId,
      role: 'PLAYER',
      status: 'APPROVED',
    },
  });

  console.log(`Found ${participants.length} participants`);

  // Create standings for each participant
  for (const participant of participants) {
    await prisma.tournamentStanding.upsert({
      where: { participantId: participant.id },
      create: {
        tournamentId,
        participantId: participant.id,
      },
      update: {},
    });
  }

  console.log('Standings created. Now calculating final placements...');

  // Import the service
  const { TournamentStandingsService } = require('../services/tournament/TournamentStandingsService');

  await TournamentStandingsService.calculateFinalPlacements(tournamentId);

  console.log('Done! Checking standings...');

  // Verify
  const standings = await prisma.tournamentStanding.findMany({
    where: { tournamentId },
    include: {
      participant: {
        include: {
          user: true,
        },
      },
    },
    orderBy: { finalPlacement: 'asc' },
  });

  for (const standing of standings) {
    const playerName = standing.participant.isManual
      ? (standing.participant.pseudo || 'Unknown')
      : (standing.participant.user?.username || 'Unknown');
    console.log(
      `${playerName}: placement=${standing.finalPlacement}, W-L=${standing.matchWins}-${standing.matchLosses}`
    );
  }
}

main().finally(() => prisma.$disconnect());

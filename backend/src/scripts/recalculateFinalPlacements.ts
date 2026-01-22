import { TournamentStandingsService } from '../services/tournament/TournamentStandingsService';

const tournamentId = process.argv[2];

if (!tournamentId) {
  console.error('Usage: npx tsx src/scripts/recalculateFinalPlacements.ts <tournamentId>');
  process.exit(1);
}

async function main() {
  console.log(`Recalculating final placements for tournament: ${tournamentId}`);

  try {
    await TournamentStandingsService.calculateFinalPlacements(tournamentId);
    console.log('Final placements calculated successfully!');

    // Display the standings
    const standings = await TournamentStandingsService.getStandings(tournamentId);

    console.log('\n=== Final Standings ===');
    standings.forEach((standing, index) => {
      const userName = standing.participant.isManual
        ? (standing.participant.pseudo || 'Unknown')
        : (standing.participant.user?.username || standing.participant.user?.discordUsername || 'Unknown');
      const placement = standing.finalPlacement ? `#${standing.finalPlacement}` : '-';
      console.log(`${index + 1}. ${userName} (${placement}) - ${standing.matchPoints} pts`);
    });

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();

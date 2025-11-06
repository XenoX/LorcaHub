"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const TournamentStandingsService_1 = require("../services/tournament/TournamentStandingsService");
const prisma = new client_1.PrismaClient();
async function recalculateStandings(tournamentId) {
    console.log(`Recalculating standings for tournament ${tournamentId}...`);
    try {
        await TournamentStandingsService_1.TournamentStandingsService.recalculateAllStandings(tournamentId);
        console.log('✓ Standings recalculated successfully!');
        // Afficher les résultats
        const standings = await prisma.tournamentStanding.findMany({
            where: { tournamentId },
            include: {
                participant: {
                    include: {
                        user: {
                            select: {
                                username: true,
                            },
                        },
                    },
                },
            },
            orderBy: [
                { matchPoints: 'desc' },
                { omwPercent: 'desc' },
                { gwPercent: 'desc' },
            ],
        });
        console.log('\nFinal standings:');
        console.log('Pos | Player     | MP | W-L-D | Games  | OMW%  | GW%   | OGW%');
        console.log('----|------------|-------|-------|--------|-------|-------|-------');
        standings.forEach((s, i) => {
            const username = s.participant.user.username?.padEnd(10) || 'Unknown'.padEnd(10);
            const mp = String(s.matchPoints).padStart(2);
            const record = `${s.matchWins}-${s.matchLosses}-${s.matchDraws}`;
            const games = `${s.gameWins}-${s.gameLosses}`;
            const omw = (s.omwPercent * 100).toFixed(1).padStart(5);
            const gw = (s.gwPercent * 100).toFixed(1).padStart(5);
            const ogw = (s.ogwPercent * 100).toFixed(1).padStart(5);
            console.log(`${String(i + 1).padStart(3)} | ${username} | ${mp}    | ${record.padEnd(5)} | ${games.padEnd(6)} | ${omw}% | ${gw}% | ${ogw}%`);
        });
    }
    catch (error) {
        console.error('Error:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Get tournament ID from command line
const tournamentId = process.argv[2];
if (!tournamentId) {
    console.error('Usage: npx tsx src/scripts/recalculateStandings.ts <tournamentId>');
    process.exit(1);
}
recalculateStandings(tournamentId);
//# sourceMappingURL=recalculateStandings.js.map
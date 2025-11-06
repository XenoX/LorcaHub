"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    const tournamentId = 'cmhlvyyqq0001rberpol7a2tq';
    // Import the service
    const { TournamentStandingsService } = require('../services/tournament/TournamentStandingsService');
    console.log('Recalculating standings for tournament:', tournamentId);
    await TournamentStandingsService.calculateFinalPlacements(tournamentId);
    console.log('Done! Checking HerculesPower standings...');
    // Verify
    const user = await prisma.user.findFirst({
        where: { username: 'HerculesPower' }
    });
    if (user) {
        const participant = await prisma.tournamentParticipant.findFirst({
            where: {
                tournamentId,
                userId: user.id
            }
        });
        if (participant) {
            const standing = await prisma.tournamentStanding.findUnique({
                where: { participantId: participant.id }
            });
            console.log('HerculesPower standing:', standing);
        }
    }
}
main().finally(() => prisma.$disconnect());
//# sourceMappingURL=recalculateStandings.js.map
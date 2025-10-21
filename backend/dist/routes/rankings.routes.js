"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../config/database");
const router = (0, express_1.Router)();
// Get leaderboard
router.get('/', async (req, res) => {
    try {
        const { format = 'INFINITY', limit = 100, offset = 0 } = req.query;
        const rankings = await database_1.prisma.userRanking.findMany({
            where: {
                format: format,
            },
            include: {
                user: {
                    select: {
                        username: true,
                    },
                },
            },
            orderBy: {
                eloRanked: 'desc',
            },
            take: parseInt(limit),
            skip: parseInt(offset),
        });
        res.json(rankings);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get user ranking
router.get('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { format = 'INFINITY' } = req.query;
        const ranking = await database_1.prisma.userRanking.findUnique({
            where: {
                userId_format: {
                    userId,
                    format: format,
                },
            },
            include: {
                user: {
                    select: {
                        username: true,
                    },
                },
            },
        });
        if (!ranking) {
            return res.status(404).json({ error: 'Ranking not found' });
        }
        res.json(ranking);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=rankings.routes.js.map
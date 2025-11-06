"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const sanitizeHtml_1 = require("../../utils/sanitizeHtml");
const library_1 = require("@prisma/client/runtime/library");
const TournamentHistoryService_1 = require("./TournamentHistoryService");
class TournamentService {
    /**
     * Check if user has permission to manage tournament (creator, TO, or ADMIN)
     * Head Judge does NOT have management permissions (only rounds/results)
     */
    static async canManageTournament(tournamentId, userId) {
        const [tournament, user] = await Promise.all([
            database_1.prisma.tournament.findUnique({
                where: { id: tournamentId },
                select: {
                    creatorId: true,
                    tournamentOrganizerId: true,
                },
            }),
            database_1.prisma.user.findUnique({
                where: { id: userId },
                select: { role: true },
            }),
        ]);
        if (!tournament)
            return false;
        // ADMIN users can manage any tournament
        if (user?.role === client_1.UserRole.ADMIN)
            return true;
        return (tournament.creatorId === userId ||
            tournament.tournamentOrganizerId === userId);
    }
    /**
     * Check if user is creator or ADMIN
     */
    static async isCreator(tournamentId, userId) {
        const [tournament, user] = await Promise.all([
            database_1.prisma.tournament.findUnique({
                where: { id: tournamentId },
                select: { creatorId: true },
            }),
            database_1.prisma.user.findUnique({
                where: { id: userId },
                select: { role: true },
            }),
        ]);
        // ADMIN users have creator permissions
        if (user?.role === client_1.UserRole.ADMIN)
            return true;
        return tournament?.creatorId === userId;
    }
    /**
     * Get approved player count for a tournament
     */
    static async getApprovedPlayerCount(tournamentId) {
        return await database_1.prisma.tournamentParticipant.count({
            where: {
                tournamentId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
            },
        });
    }
    /**
     * Get tournaments list with filters
     */
    static async getTournaments(filters) {
        const baseFilters = {};
        if (filters.query) {
            baseFilters.name = {
                contains: filters.query,
                mode: 'insensitive',
            };
        }
        if (filters.format) {
            baseFilters.format = filters.format;
        }
        if (filters.playType) {
            baseFilters.playType = filters.playType;
        }
        if (filters.status) {
            baseFilters.status = filters.status;
        }
        if (filters.proxiesAllowed !== undefined) {
            baseFilters.proxiesAllowed = filters.proxiesAllowed;
        }
        if (filters.location) {
            baseFilters.location = {
                contains: filters.location,
                mode: 'insensitive',
            };
        }
        // Build visibility filter
        const where = {
            ...baseFilters,
            OR: [
                // Public tournaments that are published, ongoing, or completed
                {
                    isPublic: true,
                    status: {
                        in: [client_1.TournamentStatus.PUBLISHED, client_1.TournamentStatus.ONGOING, client_1.TournamentStatus.COMPLETED],
                    },
                },
            ],
        };
        // If user is authenticated, also show their own tournaments (regardless of status/visibility)
        // and tournaments where they are registered as a participant, TO, or head judge
        if (filters.userId) {
            where.OR.push({
                creatorId: filters.userId,
            });
            where.OR.push({
                tournamentOrganizerId: filters.userId,
            });
            where.OR.push({
                headJudgeId: filters.userId,
            });
            where.OR.push({
                participants: {
                    some: {
                        userId: filters.userId,
                    },
                },
            });
        }
        const [tournaments, total] = await Promise.all([
            database_1.prisma.tournament.findMany({
                where,
                include: {
                    creator: {
                        select: {
                            id: true,
                            username: true,
                            discordUsername: true,
                            avatar: true,
                        },
                    },
                    _count: {
                        select: {
                            participants: {
                                where: {
                                    role: client_1.ParticipantRole.PLAYER,
                                    status: client_1.ParticipantStatus.APPROVED,
                                },
                            },
                        },
                    },
                },
                orderBy: { startDate: 'asc' },
                take: filters.limit || 20,
                skip: filters.offset || 0,
            }),
            database_1.prisma.tournament.count({ where }),
        ]);
        return {
            tournaments: tournaments.map((t) => ({
                ...t,
                entryFee: t.entryFee ? parseFloat(t.entryFee.toString()) : null,
                approvedPlayers: t._count.participants,
            })),
            total,
        };
    }
    /**
     * Get tournament by ID
     */
    static async getTournamentById(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                tournamentOrganizer: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                headJudge: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                participants: {
                    where: {
                        status: {
                            in: [client_1.ParticipantStatus.APPROVED, client_1.ParticipantStatus.PENDING, client_1.ParticipantStatus.WAITLISTED],
                        },
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        deck: {
                            select: {
                                id: true,
                                name: true,
                                format: true,
                            },
                        },
                        tournamentDeck: {
                            select: {
                                id: true,
                                name: true,
                                format: true,
                                colors: true,
                                isValid: true,
                            },
                        },
                    },
                    orderBy: [
                        { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
                        { approvalOrder: 'asc' }, // Within same status, sort by approval order
                        { createdAt: 'asc' }, // Fallback to registration time
                    ],
                },
            },
        });
        if (!tournament)
            return null;
        // Note: Anyone with the direct link can access the tournament,
        // even if it's in DRAFT status or marked as private (isPublic=false).
        // This allows organizers to share the tournament URL before publishing it.
        // Get user's participation status if authenticated
        // Only return active participations (not WITHDRAWN or REJECTED)
        let userParticipation = null;
        if (userId) {
            userParticipation = await database_1.prisma.tournamentParticipant.findFirst({
                where: {
                    tournamentId,
                    userId,
                    status: {
                        notIn: [client_1.ParticipantStatus.WITHDRAWN, client_1.ParticipantStatus.REJECTED],
                    },
                },
            });
        }
        return {
            ...tournament,
            entryFee: tournament.entryFee ? parseFloat(tournament.entryFee.toString()) : null,
            userParticipation,
        };
    }
    /**
     * Create a new tournament
     */
    static async createTournament(userId, data) {
        // Import SingleEliminationService for validation
        const { SingleEliminationService } = await Promise.resolve().then(() => __importStar(require('./SingleEliminationService')));
        // Validate topCutSize if provided
        if (data.topCutSize) {
            const validation = SingleEliminationService.validateTopCutSize(data.topCutSize, data.maxPlayers);
            if (!validation.valid) {
                throw new Error(validation.error);
            }
        }
        // Validate structure and topCutSize consistency
        if (data.structure === 'HYBRID' && !data.topCutSize) {
            throw new Error('Top Cut size is required for Hybrid tournaments');
        }
        const tournament = await database_1.prisma.tournament.create({
            data: {
                name: data.name,
                startDate: new Date(data.startDate),
                endDate: data.endDate ? new Date(data.endDate) : null,
                playType: data.playType,
                location: data.location,
                description: data.description ? (0, sanitizeHtml_1.sanitizeTeamDescription)(data.description) : null,
                maxPlayers: data.maxPlayers,
                entryFee: data.entryFee ? new library_1.Decimal(data.entryFee) : null,
                format: data.format,
                proxiesAllowed: data.proxiesAllowed ?? false,
                streamUrl: data.streamUrl,
                isPublic: data.isPublic ?? true,
                status: client_1.TournamentStatus.DRAFT,
                organizedBy: data.organizedBy,
                timezone: data.timezone,
                imageUrl: data.imageUrl,
                creatorId: userId,
                tournamentOrganizerId: data.tournamentOrganizerId,
                headJudgeId: data.headJudgeId,
                structure: data.structure,
                numberOfRounds: data.numberOfRounds,
                matchFormat: data.matchFormat,
                roundDurationMinutes: data.roundDurationMinutes,
                requireDeckRegistration: data.requireDeckRegistration ?? true,
                topCutSize: data.topCutSize,
                topCutMatchFormat: data.topCutMatchFormat,
                thirdPlaceMatch: data.thirdPlaceMatch ?? true,
            },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        // Log tournament creation
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournament.id, userId, client_1.TournamentActionType.TOURNAMENT_CREATED);
        return {
            ...tournament,
            entryFee: tournament.entryFee ? parseFloat(tournament.entryFee.toString()) : null,
        };
    }
    /**
     * Update tournament
     */
    static async updateTournament(tournamentId, userId, data) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        // Define fields that can be updated even when tournament is ongoing
        const allowedOngoingFields = [
            'headJudgeId',
            'tournamentOrganizerId',
            'streamUrl',
            'imageUrl',
            'description',
            'organizedBy',
            'endDate',
        ];
        // Check if tournament is already started
        const isStarted = tournament.status === client_1.TournamentStatus.ONGOING || tournament.status === client_1.TournamentStatus.COMPLETED;
        // Filter data to only include allowed fields for ongoing tournaments
        let filteredData = data;
        if (isStarted) {
            // For started tournaments, only keep allowed fields
            filteredData = Object.keys(data).reduce((acc, key) => {
                if (allowedOngoingFields.includes(key)) {
                    acc[key] = data[key];
                }
                return acc;
            }, {});
            // If no valid fields to update, throw error
            if (Object.keys(filteredData).length === 0) {
                throw new Error('TOURNAMENT_ALREADY_STARTED');
            }
        }
        // Cannot update requireDeckRegistration if tournament is already published
        if (filteredData.requireDeckRegistration !== undefined && tournament.status !== client_1.TournamentStatus.DRAFT) {
            throw new Error('CANNOT_UPDATE_DECK_REGISTRATION_REQUIREMENT');
        }
        // Import SingleEliminationService for validation (only if not started)
        if (!isStarted) {
            const { SingleEliminationService } = await Promise.resolve().then(() => __importStar(require('./SingleEliminationService')));
            // Validate topCutSize if provided
            if (filteredData.topCutSize) {
                const maxPlayers = filteredData.maxPlayers || tournament.maxPlayers;
                const validation = SingleEliminationService.validateTopCutSize(filteredData.topCutSize, maxPlayers);
                if (!validation.valid) {
                    throw new Error(validation.error);
                }
            }
            // Validate structure and topCutSize consistency
            const newStructure = filteredData.structure || tournament.structure;
            const newTopCutSize = filteredData.topCutSize !== undefined ? filteredData.topCutSize : tournament.topCutSize;
            if (newStructure === 'HYBRID' && !newTopCutSize) {
                throw new Error('Top Cut size is required for Hybrid tournaments');
            }
        }
        // Validate maxPlayers reduction
        if (filteredData.maxPlayers && filteredData.maxPlayers < tournament.maxPlayers) {
            const approvedPlayerCount = await database_1.prisma.tournamentParticipant.count({
                where: {
                    tournamentId,
                    role: client_1.ParticipantRole.PLAYER,
                    status: client_1.ParticipantStatus.APPROVED,
                },
            });
            if (filteredData.maxPlayers < approvedPlayerCount) {
                throw new Error('MAX_PLAYERS_BELOW_APPROVED_COUNT');
            }
        }
        const updateData = {};
        if (filteredData.name)
            updateData.name = filteredData.name;
        if (filteredData.startDate)
            updateData.startDate = new Date(filteredData.startDate);
        if (filteredData.endDate !== undefined)
            updateData.endDate = filteredData.endDate ? new Date(filteredData.endDate) : null;
        if (filteredData.playType)
            updateData.playType = filteredData.playType;
        if (filteredData.location !== undefined)
            updateData.location = filteredData.location;
        if (filteredData.description !== undefined)
            updateData.description = filteredData.description ? (0, sanitizeHtml_1.sanitizeTeamDescription)(filteredData.description) : null;
        if (filteredData.maxPlayers)
            updateData.maxPlayers = filteredData.maxPlayers;
        if (filteredData.entryFee !== undefined)
            updateData.entryFee = filteredData.entryFee ? new library_1.Decimal(filteredData.entryFee) : null;
        if (filteredData.format)
            updateData.format = filteredData.format;
        if (filteredData.proxiesAllowed !== undefined)
            updateData.proxiesAllowed = filteredData.proxiesAllowed;
        if (filteredData.streamUrl !== undefined)
            updateData.streamUrl = filteredData.streamUrl;
        if (filteredData.isPublic !== undefined)
            updateData.isPublic = filteredData.isPublic;
        if (filteredData.organizedBy !== undefined)
            updateData.organizedBy = filteredData.organizedBy;
        if (filteredData.timezone !== undefined)
            updateData.timezone = filteredData.timezone;
        if (filteredData.imageUrl !== undefined)
            updateData.imageUrl = filteredData.imageUrl;
        if (filteredData.tournamentOrganizerId !== undefined)
            updateData.tournamentOrganizerId = filteredData.tournamentOrganizerId;
        if (filteredData.headJudgeId !== undefined)
            updateData.headJudgeId = filteredData.headJudgeId;
        if (filteredData.status !== undefined)
            updateData.status = filteredData.status;
        if (filteredData.structure !== undefined)
            updateData.structure = filteredData.structure;
        if (filteredData.numberOfRounds !== undefined)
            updateData.numberOfRounds = filteredData.numberOfRounds;
        if (filteredData.matchFormat !== undefined)
            updateData.matchFormat = filteredData.matchFormat;
        if (filteredData.roundDurationMinutes !== undefined)
            updateData.roundDurationMinutes = filteredData.roundDurationMinutes;
        if (filteredData.requireDeckRegistration !== undefined)
            updateData.requireDeckRegistration = filteredData.requireDeckRegistration;
        if (filteredData.topCutSize !== undefined)
            updateData.topCutSize = filteredData.topCutSize;
        if (filteredData.topCutMatchFormat !== undefined)
            updateData.topCutMatchFormat = filteredData.topCutMatchFormat;
        if (filteredData.thirdPlaceMatch !== undefined)
            updateData.thirdPlaceMatch = filteredData.thirdPlaceMatch;
        const updated = await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: updateData,
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        // Log tournament update
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_UPDATED);
        // If status changed to PUBLISHED, log that too
        if (updateData.status === client_1.TournamentStatus.PUBLISHED && tournament.status !== client_1.TournamentStatus.PUBLISHED) {
            await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_PUBLISHED);
        }
        return {
            ...updated,
            entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
        };
    }
    /**
     * Delete tournament
     */
    static async deleteTournament(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Only creator or TO can delete
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        // Cannot delete if already started
        if (tournament.status === client_1.TournamentStatus.ONGOING || tournament.status === client_1.TournamentStatus.COMPLETED) {
            throw new Error('TOURNAMENT_ALREADY_STARTED');
        }
        await database_1.prisma.tournament.delete({
            where: { id: tournamentId },
        });
    }
    /**
     * Register participant for tournament
     */
    static async registerParticipant(tournamentId, userId, data) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Tournament must be published
        if (tournament.status !== client_1.TournamentStatus.PUBLISHED) {
            throw new Error('TOURNAMENT_NOT_PUBLISHED');
        }
        // Check if user already registered with this role
        const existingParticipant = await database_1.prisma.tournamentParticipant.findUnique({
            where: {
                tournamentId_userId_role: {
                    tournamentId,
                    userId,
                    role: data.role,
                },
            },
        });
        // If participant exists and is not withdrawn or rejected, they can't register again
        if (existingParticipant &&
            existingParticipant.status !== client_1.ParticipantStatus.WITHDRAWN &&
            existingParticipant.status !== client_1.ParticipantStatus.REJECTED) {
            throw new Error('ALREADY_REGISTERED');
        }
        // Variables to store deck references
        let originalDeckId;
        let tournamentDeckId;
        // If registering as player, check for tournament capacity (including waitlist)
        if (data.role === 'PLAYER') {
            const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
            // Calculate waitlist capacity (25% of maxPlayers)
            const waitlistCapacity = Math.ceil(tournament.maxPlayers * 0.25);
            const totalCapacity = tournament.maxPlayers + waitlistCapacity;
            // Get total pending/approved/waitlisted player count
            const totalPlayerCount = await database_1.prisma.tournamentParticipant.count({
                where: {
                    tournamentId,
                    role: client_1.ParticipantRole.PLAYER,
                    status: {
                        in: [client_1.ParticipantStatus.PENDING, client_1.ParticipantStatus.APPROVED, client_1.ParticipantStatus.WAITLISTED],
                    },
                },
            });
            // Check if we've reached total capacity (including waitlist)
            if (totalPlayerCount >= totalCapacity) {
                throw new Error('TOURNAMENT_FULL');
            }
            // Deck is required for players if tournament requires it
            if (tournament.requireDeckRegistration && !data.deckId) {
                throw new Error('DECK_REQUIRED');
            }
            // Process deck if provided
            if (data.deckId) {
                // Verify deck exists and belongs to user (include cards for snapshot)
                const deck = await database_1.prisma.deck.findUnique({
                    where: { id: data.deckId },
                    include: {
                        deckCards: {
                            include: {
                                card: true,
                            },
                        },
                    },
                });
                if (!deck) {
                    throw new Error('DECK_NOT_FOUND');
                }
                if (deck.userId !== userId) {
                    throw new Error('DECK_NOT_FOUND');
                }
                // Verify deck format is compatible with tournament format
                // CORE tournaments: only CORE decks
                // INFINITY tournaments: both CORE and INFINITY decks
                if (tournament.format === client_1.TournamentFormat.CORE && deck.format !== client_1.TournamentFormat.CORE) {
                    throw new Error('DECK_FORMAT_MISMATCH');
                }
                if (tournament.format === client_1.TournamentFormat.INFINITY &&
                    deck.format !== client_1.TournamentFormat.CORE &&
                    deck.format !== client_1.TournamentFormat.INFINITY) {
                    throw new Error('DECK_FORMAT_MISMATCH');
                }
                // Store original deck reference for information
                originalDeckId = deck.id;
                // Create a snapshot of the deck for the tournament
                // This ensures that modifications to the original deck won't affect the tournament
                const tournamentDeck = await database_1.prisma.tournamentDeck.create({
                    data: {
                        name: deck.name,
                        format: deck.format,
                        colors: deck.colors,
                        isValid: deck.isValid,
                        originalDeckId: deck.id,
                        cards: {
                            create: deck.deckCards.map((deckCard) => ({
                                cardId: deckCard.cardId,
                                quantity: deckCard.quantity,
                                isSideboard: deckCard.isSideboard,
                            })),
                        },
                    },
                });
                // Store the tournament deck ID for the participant
                tournamentDeckId = tournamentDeck.id;
            }
        }
        // If registering as streamer, stream URL is required
        if (data.role === 'STREAMER' && !data.streamUrl) {
            throw new Error('STREAM_URL_REQUIRED');
        }
        // Determine initial status based on role and tournament settings
        let status;
        if (data.role === 'JUDGE' || data.role === 'STREAMER') {
            // Judges and streamers always require approval
            status = client_1.ParticipantStatus.PENDING;
        }
        else if (data.role === 'PLAYER') {
            // For players, check if they should be waitlisted or pending/approved
            const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
            if (approvedPlayerCount >= tournament.maxPlayers) {
                // Tournament is full, player goes to waitlist
                status = client_1.ParticipantStatus.WAITLISTED;
            }
            else if (!tournament.entryFee || tournament.entryFee.equals(0)) {
                // No entry fee, auto-approve
                status = client_1.ParticipantStatus.APPROVED;
            }
            else {
                // Has entry fee, requires approval
                status = client_1.ParticipantStatus.PENDING;
            }
        }
        else {
            status = client_1.ParticipantStatus.PENDING;
        }
        // Use upsert to allow re-registration after withdrawal/rejection
        const participant = await database_1.prisma.tournamentParticipant.upsert({
            where: {
                tournamentId_userId_role: {
                    tournamentId,
                    userId,
                    role: data.role,
                },
            },
            update: {
                status,
                deckId: originalDeckId,
                tournamentDeckId,
                streamUrl: data.streamUrl,
                notes: data.notes,
            },
            create: {
                tournamentId,
                userId,
                role: data.role,
                status,
                deckId: originalDeckId,
                tournamentDeckId,
                streamUrl: data.streamUrl,
                notes: data.notes,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                deck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                    },
                },
                tournamentDeck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                        colors: true,
                        isValid: true,
                    },
                },
            },
        });
        return participant;
    }
    /**
     * Withdraw from tournament (withdraws all participations: player, judge, streamer)
     */
    static async withdrawParticipant(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Cannot withdraw if tournament already started
        if (tournament.status === client_1.TournamentStatus.ONGOING || tournament.status === client_1.TournamentStatus.COMPLETED) {
            throw new Error('TOURNAMENT_ALREADY_STARTED');
        }
        // Check if user has any active participations
        const activeParticipations = await database_1.prisma.tournamentParticipant.findMany({
            where: {
                tournamentId,
                userId,
                status: {
                    notIn: [client_1.ParticipantStatus.WITHDRAWN, client_1.ParticipantStatus.REJECTED],
                },
            },
        });
        if (activeParticipations.length === 0) {
            throw new Error('NOT_REGISTERED');
        }
        // Update ALL participations to WITHDRAWN (player, judge, streamer, etc.)
        await database_1.prisma.tournamentParticipant.updateMany({
            where: {
                tournamentId,
                userId,
                status: {
                    notIn: [client_1.ParticipantStatus.WITHDRAWN, client_1.ParticipantStatus.REJECTED],
                },
            },
            data: { status: client_1.ParticipantStatus.WITHDRAWN },
        });
    }
    /**
     * Start tournament
     */
    static async startTournament(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        // Must be published
        if (tournament.status !== client_1.TournamentStatus.PUBLISHED) {
            throw new Error('TOURNAMENT_NOT_PUBLISHED');
        }
        // Check minimum player count
        const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
        if (approvedPlayerCount < 2) {
            throw new Error('MINIMUM_TWO_PLAYERS_REQUIRED');
        }
        const updated = await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: { status: client_1.TournamentStatus.ONGOING },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        // Log tournament start
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_STARTED);
        return {
            ...updated,
            entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
        };
    }
    /**
     * Cancel tournament start (revert ONGOING to PUBLISHED)
     */
    static async cancelTournamentStart(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Only creator or TO can cancel start
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        // Must be ongoing
        if (tournament.status !== client_1.TournamentStatus.ONGOING) {
            throw new Error('TOURNAMENT_NOT_ONGOING');
        }
        // Check if any published rounds exist
        const publishedRoundCount = await database_1.prisma.tournamentRound.count({
            where: {
                tournamentId,
                isPublished: true,
            },
        });
        if (publishedRoundCount > 0) {
            throw new Error('CANNOT_CANCEL_START_WITH_ROUNDS');
        }
        // Delete all unpublished rounds and their matches
        // First, get unpublished rounds
        const unpublishedRounds = await database_1.prisma.tournamentRound.findMany({
            where: {
                tournamentId,
                isPublished: false,
            },
            select: { id: true },
        });
        // Delete matches for unpublished rounds
        if (unpublishedRounds.length > 0) {
            await database_1.prisma.tournamentMatch.deleteMany({
                where: {
                    roundId: {
                        in: unpublishedRounds.map(r => r.id),
                    },
                },
            });
            // Delete the unpublished rounds
            await database_1.prisma.tournamentRound.deleteMany({
                where: {
                    id: {
                        in: unpublishedRounds.map(r => r.id),
                    },
                },
            });
        }
        // Delete all standings to reset the tournament
        await database_1.prisma.tournamentStanding.deleteMany({
            where: { tournamentId },
        });
        // Revert to PUBLISHED status
        const updated = await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: { status: client_1.TournamentStatus.PUBLISHED },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        // Log the cancellation of tournament start
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_START_CANCELLED);
        return {
            ...updated,
            entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
        };
    }
    /**
     * Cancel tournament
     */
    static async cancelTournament(tournamentId, userId, userRole) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Only creator or TO can cancel
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        // Cannot cancel if completed
        if (tournament.status === client_1.TournamentStatus.COMPLETED) {
            throw new Error('TOURNAMENT_ALREADY_COMPLETED');
        }
        // Only ADMIN can cancel ongoing tournaments
        if (tournament.status === client_1.TournamentStatus.ONGOING && userRole !== 'ADMIN') {
            throw new Error('ONLY_ADMIN_CAN_CANCEL_ONGOING');
        }
        const updated = await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: { status: client_1.TournamentStatus.CANCELLED },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
        });
        return {
            ...updated,
            entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
        };
    }
    /**
     * Get tournament participants (for admin panel)
     */
    static async getParticipants(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions (creator, TO, Head Judge, approved Judge, or ADMIN)
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });
        // Check if user is an approved judge
        const userParticipation = await database_1.prisma.tournamentParticipant.findFirst({
            where: {
                tournamentId,
                userId,
                role: client_1.ParticipantRole.JUDGE,
                status: client_1.ParticipantStatus.APPROVED,
            },
        });
        const canView = user?.role === client_1.UserRole.ADMIN ||
            tournament.creatorId === userId ||
            tournament.tournamentOrganizerId === userId ||
            tournament.headJudgeId === userId ||
            !!userParticipation;
        if (!canView) {
            throw new Error('UNAUTHORIZED');
        }
        // Check if user can see tournament decks
        // Only approved judges and head judge can see decks
        const isApprovedJudge = userParticipation &&
            userParticipation.role === client_1.ParticipantRole.JUDGE &&
            userParticipation.status === client_1.ParticipantStatus.APPROVED;
        const isHeadJudge = tournament.headJudgeId === userId;
        const canViewDecks = isApprovedJudge || isHeadJudge;
        const participants = await database_1.prisma.tournamentParticipant.findMany({
            where: { tournamentId },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                        email: true,
                    },
                },
                deck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                    },
                },
                tournamentDeck: canViewDecks ? {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                        colors: true,
                        isValid: true,
                    },
                } : false,
            },
            orderBy: [
                { role: 'asc' },
                { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
                { approvalOrder: 'asc' }, // Within same status, sort by approval order
                { createdAt: 'asc' }, // Fallback to registration time
            ],
        });
        return participants;
    }
    /**
     * Approve participant
     */
    static async approveParticipant(tournamentId, participantId, userId, overwriteStreamUrl) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { id: participantId },
        });
        if (!participant || participant.tournamentId !== tournamentId) {
            throw new Error('PARTICIPANT_NOT_FOUND');
        }
        if (participant.status !== client_1.ParticipantStatus.PENDING && participant.status !== client_1.ParticipantStatus.WAITLISTED) {
            throw new Error('PARTICIPANT_NOT_PENDING');
        }
        // If player, check capacity and calculate approval order
        let approvalOrder;
        if (participant.role === client_1.ParticipantRole.PLAYER) {
            const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
            if (approvedPlayerCount >= tournament.maxPlayers) {
                throw new Error('TOURNAMENT_FULL');
            }
            // Calculate approval order (max approvalOrder + 1)
            const maxOrderParticipant = await database_1.prisma.tournamentParticipant.findFirst({
                where: {
                    tournamentId,
                    role: client_1.ParticipantRole.PLAYER,
                    status: client_1.ParticipantStatus.APPROVED,
                    approvalOrder: { not: null },
                },
                orderBy: { approvalOrder: 'desc' },
            });
            approvalOrder = (maxOrderParticipant?.approvalOrder ?? 0) + 1;
        }
        // If streamer and overwriteStreamUrl is true, update tournament streamUrl
        if (participant.role === client_1.ParticipantRole.STREAMER && overwriteStreamUrl && participant.streamUrl) {
            await database_1.prisma.tournament.update({
                where: { id: tournamentId },
                data: { streamUrl: participant.streamUrl },
            });
        }
        const updated = await database_1.prisma.tournamentParticipant.update({
            where: { id: participantId },
            data: {
                status: client_1.ParticipantStatus.APPROVED,
                approvalOrder,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                deck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                    },
                },
            },
        });
        return updated;
    }
    /**
     * Reject participant
     */
    static async rejectParticipant(tournamentId, participantId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { id: participantId },
        });
        if (!participant || participant.tournamentId !== tournamentId) {
            throw new Error('PARTICIPANT_NOT_FOUND');
        }
        if (participant.status !== client_1.ParticipantStatus.PENDING && participant.status !== client_1.ParticipantStatus.WAITLISTED) {
            throw new Error('PARTICIPANT_NOT_PENDING');
        }
        const updated = await database_1.prisma.tournamentParticipant.update({
            where: { id: participantId },
            data: { status: client_1.ParticipantStatus.REJECTED },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                deck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                    },
                },
            },
        });
        return updated;
    }
    /**
     * Waitlist an approved participant (only for PUBLISHED tournaments)
     */
    static async waitlistParticipant(tournamentId, participantId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Only allow waitlisting in PUBLISHED status
        if (tournament.status !== client_1.TournamentStatus.PUBLISHED) {
            throw new Error('TOURNAMENT_NOT_PUBLISHED');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { id: participantId },
        });
        if (!participant || participant.tournamentId !== tournamentId) {
            throw new Error('PARTICIPANT_NOT_FOUND');
        }
        if (participant.role !== client_1.ParticipantRole.PLAYER) {
            throw new Error('ONLY_PLAYERS_CAN_BE_WAITLISTED');
        }
        if (participant.status !== client_1.ParticipantStatus.APPROVED) {
            throw new Error('PARTICIPANT_NOT_APPROVED');
        }
        const updated = await database_1.prisma.tournamentParticipant.update({
            where: { id: participantId },
            data: {
                status: client_1.ParticipantStatus.WAITLISTED,
                approvalOrder: null, // Reset approval order
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                deck: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                    },
                },
            },
        });
        return updated;
    }
    /**
     * Remove participant
     */
    static async removeParticipant(tournamentId, participantId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('TOURNAMENT_NOT_FOUND');
        }
        // Check permissions
        const canManage = await this.canManageTournament(tournamentId, userId);
        if (!canManage) {
            throw new Error('UNAUTHORIZED');
        }
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { id: participantId },
        });
        if (!participant || participant.tournamentId !== tournamentId) {
            throw new Error('PARTICIPANT_NOT_FOUND');
        }
        await database_1.prisma.tournamentParticipant.delete({
            where: { id: participantId },
        });
    }
    /**
     * Récupère toutes les rondes d'un tournoi
     */
    static async getRounds(tournamentId) {
        return await database_1.prisma.tournamentRound.findMany({
            where: { tournamentId },
            orderBy: { roundNumber: 'asc' },
            include: {
                matches: {
                    include: {
                        player1: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        player2: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        winner: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                    },
                },
            },
        });
    }
    /**
     * Récupère une ronde spécifique avec tous ses matchs
     */
    static async getRoundWithMatches(roundId) {
        return await database_1.prisma.tournamentRound.findUnique({
            where: { id: roundId },
            include: {
                tournament: true,
                matches: {
                    include: {
                        player1: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        player2: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        winner: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        reportedBy: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                    },
                    orderBy: { tableNumber: 'asc' },
                },
            },
        });
    }
    /**
     * Récupère tous les matchs d'un tournoi, optionnellement filtrés par ronde
     */
    static async getMatches(tournamentId, roundId) {
        return await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                ...(roundId && { roundId }),
            },
            include: {
                round: true,
                player1: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                player2: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                winner: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
                reportedBy: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                        avatar: true,
                    },
                },
            },
            orderBy: [{ round: { roundNumber: 'asc' } }, { tableNumber: 'asc' }],
        });
    }
}
exports.TournamentService = TournamentService;
//# sourceMappingURL=TournamentService.js.map
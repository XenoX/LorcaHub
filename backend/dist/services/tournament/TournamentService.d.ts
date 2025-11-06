import { Decimal } from '@prisma/client/runtime/library';
interface CreateTournamentData {
    name: string;
    startDate: string;
    endDate?: string;
    playType: 'REMOTE' | 'PHYSICAL';
    location?: string;
    description?: string;
    maxPlayers: number;
    entryFee?: number;
    format: 'CORE' | 'INFINITY';
    proxiesAllowed?: boolean;
    streamUrl?: string;
    isPublic?: boolean;
    organizedBy?: string;
    timezone: string;
    imageUrl?: string | null;
    tournamentOrganizerId?: string;
    headJudgeId?: string;
    structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
    numberOfRounds?: number;
    matchFormat?: 'BO1' | 'BO3' | 'BO5';
    roundDurationMinutes?: number;
    requireDeckRegistration?: boolean;
    topCutSize?: number;
    topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5';
    thirdPlaceMatch?: boolean;
}
interface UpdateTournamentData {
    name?: string;
    startDate?: string;
    endDate?: string | null;
    playType?: 'REMOTE' | 'PHYSICAL';
    location?: string | null;
    description?: string | null;
    maxPlayers?: number;
    entryFee?: number;
    format?: 'CORE' | 'INFINITY';
    proxiesAllowed?: boolean;
    streamUrl?: string | null;
    isPublic?: boolean;
    organizedBy?: string | null;
    timezone?: string;
    imageUrl?: string | null;
    tournamentOrganizerId?: string | null;
    headJudgeId?: string | null;
    status?: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
    structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
    numberOfRounds?: number | null;
    matchFormat?: 'BO1' | 'BO3' | 'BO5';
    roundDurationMinutes?: number | null;
    requireDeckRegistration?: boolean;
    topCutSize?: number | null;
    topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5' | null;
    thirdPlaceMatch?: boolean;
}
interface TournamentFilters {
    query?: string;
    format?: 'CORE' | 'INFINITY';
    playType?: 'REMOTE' | 'PHYSICAL';
    status?: string;
    location?: string;
    proxiesAllowed?: boolean;
    limit?: number;
    offset?: number;
    userId?: string;
}
interface RegisterParticipantData {
    role: 'PLAYER' | 'JUDGE' | 'STREAMER';
    deckId?: string;
    streamUrl?: string;
    notes?: string;
}
export declare class TournamentService {
    /**
     * Check if user has permission to manage tournament (creator, TO, or ADMIN)
     * Head Judge does NOT have management permissions (only rounds/results)
     */
    private static canManageTournament;
    /**
     * Check if user is creator or ADMIN
     */
    private static isCreator;
    /**
     * Get approved player count for a tournament
     */
    private static getApprovedPlayerCount;
    /**
     * Get tournaments list with filters
     */
    static getTournaments(filters: TournamentFilters): Promise<{
        tournaments: {
            entryFee: number | null;
            approvedPlayers: number;
            _count: {
                participants: number;
            };
            creator: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            status: import(".prisma/client").$Enums.TournamentStatus;
            isPublic: boolean;
            format: import(".prisma/client").$Enums.TournamentFormat;
            imageUrl: string | null;
            description: string | null;
            streamUrl: string | null;
            startDate: Date;
            endDate: Date | null;
            playType: import(".prisma/client").$Enums.TournamentPlayType;
            location: string | null;
            maxPlayers: number;
            proxiesAllowed: boolean;
            organizedBy: string | null;
            timezone: string;
            structure: import(".prisma/client").$Enums.TournamentStructure;
            numberOfRounds: number | null;
            currentRound: number | null;
            matchFormat: import(".prisma/client").$Enums.MatchFormat;
            roundDurationMinutes: number | null;
            requireDeckRegistration: boolean;
            topCutSize: number | null;
            topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
            eliminationStartRound: number | null;
            thirdPlaceMatch: boolean;
            creatorId: string;
            tournamentOrganizerId: string | null;
            headJudgeId: string | null;
        }[];
        total: number;
    }>;
    /**
     * Get tournament by ID
     */
    static getTournamentById(tournamentId: string, userId?: string): Promise<{
        entryFee: number | null;
        userParticipation: {
            role: import(".prisma/client").$Enums.ParticipantRole;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.ParticipantStatus;
            deckId: string | null;
            tournamentId: string;
            approvalOrder: number | null;
            tournamentDeckId: string | null;
            streamUrl: string | null;
            notes: string | null;
        } | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        tournamentOrganizer: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        headJudge: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        participants: ({
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
            deck: {
                id: string;
                name: string;
                format: import(".prisma/client").$Enums.DeckFormat;
            } | null;
            tournamentDeck: {
                id: string;
                name: string;
                format: import(".prisma/client").$Enums.DeckFormat;
                colors: string[];
                isValid: boolean;
            } | null;
        } & {
            role: import(".prisma/client").$Enums.ParticipantRole;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.ParticipantStatus;
            deckId: string | null;
            tournamentId: string;
            approvalOrder: number | null;
            tournamentDeckId: string | null;
            streamUrl: string | null;
            notes: string | null;
        })[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    } | null>;
    /**
     * Create a new tournament
     */
    static createTournament(userId: string, data: CreateTournamentData): Promise<{
        entryFee: number | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    }>;
    /**
     * Update tournament
     */
    static updateTournament(tournamentId: string, userId: string, data: UpdateTournamentData): Promise<{
        entryFee: number | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    }>;
    /**
     * Delete tournament
     */
    static deleteTournament(tournamentId: string, userId: string): Promise<void>;
    /**
     * Register participant for tournament
     */
    static registerParticipant(tournamentId: string, userId: string, data: RegisterParticipantData): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        deck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
        } | null;
        tournamentDeck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
            colors: string[];
            isValid: boolean;
        } | null;
    } & {
        role: import(".prisma/client").$Enums.ParticipantRole;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.ParticipantStatus;
        deckId: string | null;
        tournamentId: string;
        approvalOrder: number | null;
        tournamentDeckId: string | null;
        streamUrl: string | null;
        notes: string | null;
    }>;
    /**
     * Withdraw from tournament (withdraws all participations: player, judge, streamer)
     */
    static withdrawParticipant(tournamentId: string, userId: string): Promise<void>;
    /**
     * Start tournament
     */
    static startTournament(tournamentId: string, userId: string): Promise<{
        entryFee: number | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    }>;
    /**
     * Cancel tournament start (revert ONGOING to PUBLISHED)
     */
    static cancelTournamentStart(tournamentId: string, userId: string): Promise<{
        entryFee: number | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    }>;
    /**
     * Cancel tournament
     */
    static cancelTournament(tournamentId: string, userId: string, userRole?: string): Promise<{
        entryFee: number | null;
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: import(".prisma/client").$Enums.TournamentStatus;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.TournamentFormat;
        imageUrl: string | null;
        description: string | null;
        streamUrl: string | null;
        startDate: Date;
        endDate: Date | null;
        playType: import(".prisma/client").$Enums.TournamentPlayType;
        location: string | null;
        maxPlayers: number;
        proxiesAllowed: boolean;
        organizedBy: string | null;
        timezone: string;
        structure: import(".prisma/client").$Enums.TournamentStructure;
        numberOfRounds: number | null;
        currentRound: number | null;
        matchFormat: import(".prisma/client").$Enums.MatchFormat;
        roundDurationMinutes: number | null;
        requireDeckRegistration: boolean;
        topCutSize: number | null;
        topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
        eliminationStartRound: number | null;
        thirdPlaceMatch: boolean;
        creatorId: string;
        tournamentOrganizerId: string | null;
        headJudgeId: string | null;
    }>;
    /**
     * Get tournament participants (for admin panel)
     */
    static getParticipants(tournamentId: string, userId: string): Promise<({
        user: {
            discordUsername: string | null;
            avatar: string | null;
            email: string | null;
            id: string;
            username: string | null;
        };
        deck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
        } | null;
        tournamentDeck: {
            id: string;
            createdAt: Date;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
            colors: string[];
            isValid: boolean;
            originalDeckId: string | null;
        } | null;
    } & {
        role: import(".prisma/client").$Enums.ParticipantRole;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.ParticipantStatus;
        deckId: string | null;
        tournamentId: string;
        approvalOrder: number | null;
        tournamentDeckId: string | null;
        streamUrl: string | null;
        notes: string | null;
    })[]>;
    /**
     * Approve participant
     */
    static approveParticipant(tournamentId: string, participantId: string, userId: string, overwriteStreamUrl?: boolean): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        deck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
        } | null;
    } & {
        role: import(".prisma/client").$Enums.ParticipantRole;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.ParticipantStatus;
        deckId: string | null;
        tournamentId: string;
        approvalOrder: number | null;
        tournamentDeckId: string | null;
        streamUrl: string | null;
        notes: string | null;
    }>;
    /**
     * Reject participant
     */
    static rejectParticipant(tournamentId: string, participantId: string, userId: string): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        deck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
        } | null;
    } & {
        role: import(".prisma/client").$Enums.ParticipantRole;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.ParticipantStatus;
        deckId: string | null;
        tournamentId: string;
        approvalOrder: number | null;
        tournamentDeckId: string | null;
        streamUrl: string | null;
        notes: string | null;
    }>;
    /**
     * Waitlist an approved participant (only for PUBLISHED tournaments)
     */
    static waitlistParticipant(tournamentId: string, participantId: string, userId: string): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        deck: {
            id: string;
            name: string;
            format: import(".prisma/client").$Enums.DeckFormat;
        } | null;
    } & {
        role: import(".prisma/client").$Enums.ParticipantRole;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.ParticipantStatus;
        deckId: string | null;
        tournamentId: string;
        approvalOrder: number | null;
        tournamentDeckId: string | null;
        streamUrl: string | null;
        notes: string | null;
    }>;
    /**
     * Remove participant
     */
    static removeParticipant(tournamentId: string, participantId: string, userId: string): Promise<void>;
    /**
     * Récupère toutes les rondes d'un tournoi
     */
    static getRounds(tournamentId: string): Promise<({
        matches: ({
            player1: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
            player2: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
            winner: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.TournamentMatchStatus;
            tournamentId: string;
            isThirdPlaceMatch: boolean;
            tableNumber: number | null;
            isBye: boolean;
            resultType: import(".prisma/client").$Enums.MatchResultType | null;
            reportedAt: Date | null;
            canBeOverridden: boolean;
            bracketPosition: number | null;
            nextMatchId: string | null;
            roundId: string;
            player1Id: string | null;
            player2Id: string | null;
            winnerId: string | null;
            reportedById: string | null;
        })[];
    } & {
        id: string;
        createdAt: Date;
        tournamentId: string;
        roundNumber: number;
        roundType: import(".prisma/client").$Enums.RoundType;
        eliminationRound: string | null;
        isPublished: boolean;
        publishedAt: Date | null;
        startedAt: Date | null;
    })[]>;
    /**
     * Récupère une ronde spécifique avec tous ses matchs
     */
    static getRoundWithMatches(roundId: string): Promise<({
        tournament: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            status: import(".prisma/client").$Enums.TournamentStatus;
            isPublic: boolean;
            format: import(".prisma/client").$Enums.TournamentFormat;
            imageUrl: string | null;
            description: string | null;
            streamUrl: string | null;
            startDate: Date;
            endDate: Date | null;
            playType: import(".prisma/client").$Enums.TournamentPlayType;
            location: string | null;
            maxPlayers: number;
            entryFee: Decimal | null;
            proxiesAllowed: boolean;
            organizedBy: string | null;
            timezone: string;
            structure: import(".prisma/client").$Enums.TournamentStructure;
            numberOfRounds: number | null;
            currentRound: number | null;
            matchFormat: import(".prisma/client").$Enums.MatchFormat;
            roundDurationMinutes: number | null;
            requireDeckRegistration: boolean;
            topCutSize: number | null;
            topCutMatchFormat: import(".prisma/client").$Enums.MatchFormat | null;
            eliminationStartRound: number | null;
            thirdPlaceMatch: boolean;
            creatorId: string;
            tournamentOrganizerId: string | null;
            headJudgeId: string | null;
        };
        matches: ({
            player1: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
            player2: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
            winner: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
            reportedBy: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.TournamentMatchStatus;
            tournamentId: string;
            isThirdPlaceMatch: boolean;
            tableNumber: number | null;
            isBye: boolean;
            resultType: import(".prisma/client").$Enums.MatchResultType | null;
            reportedAt: Date | null;
            canBeOverridden: boolean;
            bracketPosition: number | null;
            nextMatchId: string | null;
            roundId: string;
            player1Id: string | null;
            player2Id: string | null;
            winnerId: string | null;
            reportedById: string | null;
        })[];
    } & {
        id: string;
        createdAt: Date;
        tournamentId: string;
        roundNumber: number;
        roundType: import(".prisma/client").$Enums.RoundType;
        eliminationRound: string | null;
        isPublished: boolean;
        publishedAt: Date | null;
        startedAt: Date | null;
    }) | null>;
    /**
     * Récupère tous les matchs d'un tournoi, optionnellement filtrés par ronde
     */
    static getMatches(tournamentId: string, roundId?: string): Promise<({
        player1: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        player2: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        winner: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        reportedBy: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
        round: {
            id: string;
            createdAt: Date;
            tournamentId: string;
            roundNumber: number;
            roundType: import(".prisma/client").$Enums.RoundType;
            eliminationRound: string | null;
            isPublished: boolean;
            publishedAt: Date | null;
            startedAt: Date | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.TournamentMatchStatus;
        tournamentId: string;
        isThirdPlaceMatch: boolean;
        tableNumber: number | null;
        isBye: boolean;
        resultType: import(".prisma/client").$Enums.MatchResultType | null;
        reportedAt: Date | null;
        canBeOverridden: boolean;
        bracketPosition: number | null;
        nextMatchId: string | null;
        roundId: string;
        player1Id: string | null;
        player2Id: string | null;
        winnerId: string | null;
        reportedById: string | null;
    })[]>;
}
export {};
//# sourceMappingURL=TournamentService.d.ts.map
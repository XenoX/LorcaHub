-- CreateEnum
CREATE TYPE "CardType" AS ENUM ('CHARACTER', 'ACTION', 'ITEM', 'LOCATION');

-- CreateEnum
CREATE TYPE "CardRarity" AS ENUM ('COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "TeamMemberRole" AS ENUM ('CREATOR', 'ADMINISTRATOR', 'MODERATOR', 'RECRUITER', 'MEMBER');

-- CreateEnum
CREATE TYPE "TeamApplicationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "DeckFormat" AS ENUM ('INFINITY', 'CORE');

-- CreateEnum
CREATE TYPE "DeckPlayGameResult" AS ENUM ('WIN', 'LOSS', 'DRAW');

-- CreateEnum
CREATE TYPE "TournamentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TournamentPlayType" AS ENUM ('REMOTE', 'PHYSICAL');

-- CreateEnum
CREATE TYPE "TournamentFormat" AS ENUM ('CORE', 'INFINITY');

-- CreateEnum
CREATE TYPE "ParticipantRole" AS ENUM ('PLAYER', 'STREAMER');

-- CreateEnum
CREATE TYPE "TournamentRole" AS ENUM ('ADMIN', 'HEAD_JUDGE', 'JUDGE');

-- CreateEnum
CREATE TYPE "ParticipantStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'WAITLISTED');

-- CreateEnum
CREATE TYPE "TournamentStructure" AS ENUM ('SWISS', 'SINGLE_ELIMINATION', 'HYBRID');

-- CreateEnum
CREATE TYPE "MatchFormat" AS ENUM ('BO1', 'BO3', 'BO5');

-- CreateEnum
CREATE TYPE "RoundType" AS ENUM ('SWISS', 'ELIMINATION');

-- CreateEnum
CREATE TYPE "TournamentMatchStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "MatchResultType" AS ENUM ('WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_1_0_INCOMPLETE', 'WIN_1_1_INCOMPLETE', 'WIN_1_1_DRAW', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2', 'WIN_1_0_INCOMPLETE_BO5', 'WIN_2_0_INCOMPLETE', 'WIN_2_1_INCOMPLETE', 'WIN_2_2_DRAW', 'DRAW', 'BYE', 'WIN_BY_FORFEIT');

-- CreateEnum
CREATE TYPE "TournamentActionType" AS ENUM ('TOURNAMENT_CREATED', 'TOURNAMENT_UPDATED', 'TOURNAMENT_PUBLISHED', 'TOURNAMENT_STARTED', 'TOURNAMENT_START_CANCELLED', 'ROUND_GENERATED', 'ROUND_PUBLISHED', 'ROUND_DELETED', 'TIMER_STARTED', 'MATCH_EDITED', 'RESULT_REPORTED', 'RESULT_OVERRIDDEN', 'PLAYER_DROPPED', 'PLAYER_UNDROPPED', 'TOURNAMENT_COMPLETED', 'TOURNAMENT_CANCELLED', 'TIME_EXTENSION_ADDED', 'TIMER_ADJUSTED');

-- CreateEnum
CREATE TYPE "ReportableType" AS ENUM ('DECK', 'TEAM', 'TOURNAMENT', 'CREATOR');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "DuelRoomStatus" AS ENUM ('WAITING', 'DECK_SELECTION', 'TOSS', 'STARTING_HANDS', 'MULLIGAN', 'IN_PROGRESS', 'BETWEEN_GAMES', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "DuelActionType" AS ENUM ('JOIN_ROOM', 'SELECT_DECK', 'READY', 'DRAW_STARTING_HAND', 'MULLIGAN', 'NEXT_TURN', 'DRAW_CARD', 'PLAY_CARD', 'DISCARD_CARD', 'MOVE_FROM_HAND_TO_DECK', 'INK_CARD_FROM_HAND', 'INK_CARD_FROM_DECK', 'INK_CARD_FROM_BOARD', 'MOVE_TO_BOARD', 'MOVE_TO_HAND', 'MOVE_TO_DECK', 'MOVE_TO_DISCARD', 'MOVE_FROM_DISCARD_TO_HAND', 'MOVE_FROM_DISCARD_TO_INK', 'MOVE_FROM_DISCARD_TO_DECK', 'MOVE_FROM_DISCARD_TO_BOARD', 'MOVE_FROM_INK_TO_HAND', 'MOVE_FROM_INK_TO_DISCARD', 'MOVE_FROM_INK_TO_BOARD', 'MOVE_FROM_INK_TO_DECK', 'TAP_CARD', 'UNTAP_CARD', 'ADD_MARKER', 'REMOVE_MARKER', 'MODIFY_DAMAGE', 'SCRY_START', 'SCRY_COMPLETE', 'SCRY_DIG_DEEPER', 'REVEAL_TOP_CARD', 'REVEAL_HAND_CARD', 'REVEAL_FULL_HAND', 'REVEAL_INK_CARDS', 'CHOOSE_OPPONENT_HAND_CARDS', 'CHOOSE_OPPONENT_BOARD_CARDS', 'CHOOSE_OWN_BOARD_CARDS', 'SHUFFLE_DECK', 'BOOST_FROM_DECK', 'BOOST_FROM_HAND', 'BOOST_FROM_DISCARD', 'BOOST_FROM_BOARD', 'REVEAL_STACKED_CARD', 'MOVE_STACKED_TO_HAND', 'MOVE_STACKED_TO_DISCARD', 'MOVE_STACKED_TO_DECK', 'MOVE_STACKED_TO_BOARD', 'MOVE_STACKED_TO_INK', 'ALTER_FROM_HAND', 'MOVE_TO_LOCATION', 'LEAVE_LOCATION', 'SEARCH_DECK_START', 'SEARCH_DECK_TO_HAND', 'SEARCH_DECK_TO_HAND_REVEALED', 'SEARCH_DECK_TO_BOARD', 'SEARCH_DECK_TO_INK', 'SEARCH_DECK_TO_INK_HIDDEN', 'SEARCH_DECK_TO_DISCARD', 'UPDATE_LORE', 'SURRENDER', 'DECLARE_VICTORY', 'CONFIRM_VICTORY', 'REJECT_VICTORY', 'DECLARE_DRAW', 'CONFIRM_DRAW', 'REJECT_DRAW');

-- CreateTable
CREATE TABLE "Set" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "setCode" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "releaseDate" TIMESTAMP(3),
    "prereleaseDate" TIMESTAMP(3),
    "hasAllCards" BOOLEAN NOT NULL DEFAULT true,
    "coreAllowed" BOOLEAN NOT NULL DEFAULT true,
    "infinityAllowed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Set_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SetTranslation" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "SetTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "globalId" INTEGER NOT NULL,
    "setCode" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "variant" TEXT,
    "type" "CardType" NOT NULL,
    "cost" INTEGER NOT NULL,
    "inkwell" BOOLEAN NOT NULL DEFAULT false,
    "colors" TEXT[],
    "strength" INTEGER,
    "willpower" INTEGER,
    "lore" INTEGER,
    "moveCost" INTEGER,
    "rarity" "CardRarity" NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imageFoilUrl" TEXT,
    "hasNonFoil" BOOLEAN NOT NULL DEFAULT true,
    "hasFoil" BOOLEAN NOT NULL DEFAULT false,
    "cardMarketUrl" TEXT,
    "cardMarketProductId" INTEGER,
    "cardMarketUrlSetByUserId" TEXT,
    "coreAllowed" BOOLEAN NOT NULL DEFAULT true,
    "coreBannedSince" TIMESTAMP(3),
    "infinityAllowed" BOOLEAN NOT NULL DEFAULT true,
    "infinityBannedSince" TIMESTAMP(3),
    "artists" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardTranslation" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT,
    "fullName" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "flavorText" TEXT,
    "imageUrl" TEXT NOT NULL,
    "story" TEXT,
    "cardIdentifier" TEXT,
    "thumbnailUrl" TEXT,
    "abilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "keywordAbilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "subtypes" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "CardTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardMarketPrice" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "productId" INTEGER NOT NULL,
    "sell" DECIMAL(10,2),
    "low" DECIMAL(10,2),
    "lowExPlus" DECIMAL(10,2),
    "lowFoil" DECIMAL(10,2),
    "avg" DECIMAL(10,2),
    "trend" DECIMAL(10,2),
    "trendFoil" DECIMAL(10,2),
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardMarketPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT,
    "email" TEXT,
    "password" TEXT,
    "discordId" TEXT,
    "discordUsername" TEXT,
    "avatar" TEXT,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "preferredCurrency" TEXT NOT NULL DEFAULT 'EUR',
    "isPublicCollection" BOOLEAN NOT NULL DEFAULT false,
    "isPublicWishlist" BOOLEAN NOT NULL DEFAULT false,
    "isPublicForTrade" BOOLEAN NOT NULL DEFAULT false,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "leftTeamAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "tagNumber" INTEGER NOT NULL DEFAULT 1,
    "shortDescription" TEXT,
    "description" TEXT,
    "logoUrl" TEXT,
    "location" TEXT,
    "locationLat" DECIMAL(10,8),
    "locationLng" DECIMAL(11,8),
    "countryCode" VARCHAR(2),
    "isRecruiting" BOOLEAN NOT NULL DEFAULT true,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "TeamMemberRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamApplication" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "message" TEXT,
    "status" "TeamApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamInvite" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamApplicationQuestion" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamApplicationQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamApplicationAnswer" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamApplicationAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deck" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "youtubeUrl" TEXT,
    "format" "DeckFormat" NOT NULL,
    "colors" TEXT[],
    "archetypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isValid" BOOLEAN NOT NULL DEFAULT false,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "isOfficial" BOOLEAN NOT NULL DEFAULT false,
    "sharedWithTeam" BOOLEAN NOT NULL DEFAULT true,
    "sessionsShareToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Deck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckLike" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeckLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckCard" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "isSideboard" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER,

    CONSTRAINT "DeckCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckPlaySession" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "deckSnapshot" JSONB NOT NULL,
    "tournamentId" TEXT,
    "tournamentParticipantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlaySession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckPlayMatch" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "opponentName" TEXT,
    "opponentColors" TEXT[],
    "opponentArchetypes" TEXT[],
    "format" "MatchFormat" NOT NULL,
    "tournamentMatchId" TEXT,
    "createdById" TEXT,
    "duelRoomId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlayMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckPlayGame" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "gameNumber" INTEGER NOT NULL,
    "result" "DeckPlayGameResult" NOT NULL,
    "wentFirst" BOOLEAN,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeckPlayGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentDeck" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "format" "DeckFormat" NOT NULL,
    "colors" TEXT[],
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "originalDeckId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentDeckCard" (
    "id" TEXT NOT NULL,
    "tournamentDeckId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "isSideboard" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TournamentDeckCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCardCollection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "foilQuantity" INTEGER NOT NULL DEFAULT 0,
    "wishQuantity" INTEGER NOT NULL DEFAULT 0,
    "wishFoilQuantity" INTEGER NOT NULL DEFAULT 0,
    "tradeQuantity" INTEGER NOT NULL DEFAULT 0,
    "tradeFoilQuantity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCardCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRanking" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "format" "DeckFormat" NOT NULL,
    "eloRanked" INTEGER NOT NULL DEFAULT 1200,
    "winsRanked" INTEGER NOT NULL DEFAULT 0,
    "lossesRanked" INTEGER NOT NULL DEFAULT 0,
    "eloUnranked" INTEGER NOT NULL DEFAULT 1200,
    "winsUnranked" INTEGER NOT NULL DEFAULT 0,
    "lossesUnranked" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserRanking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tournament" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "playType" "TournamentPlayType" NOT NULL,
    "location" TEXT,
    "description" TEXT,
    "maxPlayers" INTEGER NOT NULL,
    "entryFee" DECIMAL(10,2),
    "format" "TournamentFormat" NOT NULL,
    "proxiesAllowed" BOOLEAN NOT NULL DEFAULT false,
    "allowedProxySets" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "streamUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "publicDecklists" BOOLEAN NOT NULL DEFAULT false,
    "status" "TournamentStatus" NOT NULL DEFAULT 'DRAFT',
    "organizedBy" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Paris',
    "imageUrl" TEXT,
    "structure" "TournamentStructure" NOT NULL DEFAULT 'SWISS',
    "numberOfRounds" INTEGER,
    "currentRound" INTEGER,
    "matchFormat" "MatchFormat" NOT NULL DEFAULT 'BO3',
    "roundDurationMinutes" INTEGER,
    "requireDeckRegistration" BOOLEAN NOT NULL DEFAULT true,
    "requireApproval" BOOLEAN NOT NULL DEFAULT false,
    "topCutSize" INTEGER,
    "topCutMatchFormat" "MatchFormat",
    "topCutRoundDurationMinutes" INTEGER,
    "eliminationStartRound" INTEGER,
    "thirdPlaceMatch" BOOLEAN NOT NULL DEFAULT true,
    "isInterTeam" BOOLEAN NOT NULL DEFAULT false,
    "broadcastMessage" TEXT,
    "checkInEnabled" BOOLEAN NOT NULL DEFAULT true,
    "checkInStartMinutes" INTEGER NOT NULL DEFAULT 60,
    "checkInEndMinutes" INTEGER NOT NULL DEFAULT 0,
    "requireColors" BOOLEAN NOT NULL DEFAULT false,
    "publicColors" BOOLEAN NOT NULL DEFAULT false,
    "requireDecklistExternal" BOOLEAN NOT NULL DEFAULT false,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tournament_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentParticipant" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT,
    "role" "ParticipantRole" NOT NULL,
    "status" "ParticipantStatus" NOT NULL DEFAULT 'PENDING',
    "approvalOrder" INTEGER,
    "tournamentDeckId" TEXT,
    "colors" TEXT[],
    "streamUrl" TEXT,
    "notes" TEXT,
    "staffNotes" TEXT,
    "isManual" BOOLEAN NOT NULL DEFAULT false,
    "pseudo" TEXT,
    "checkedIn" BOOLEAN NOT NULL DEFAULT false,
    "checkedInAt" TIMESTAMP(3),
    "checkedInById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentRound" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "roundType" "RoundType" NOT NULL DEFAULT 'SWISS',
    "eliminationRound" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "timerAdjustmentMinutes" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TournamentRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentMatch" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "tableNumber" INTEGER,
    "player1Id" TEXT,
    "player2Id" TEXT,
    "isBye" BOOLEAN NOT NULL DEFAULT false,
    "status" "TournamentMatchStatus" NOT NULL DEFAULT 'PENDING',
    "winnerId" TEXT,
    "resultType" "MatchResultType",
    "reportedById" TEXT,
    "reportedAt" TIMESTAMP(3),
    "canBeOverridden" BOOLEAN NOT NULL DEFAULT true,
    "player1Lore" INTEGER NOT NULL DEFAULT 0,
    "player2Lore" INTEGER NOT NULL DEFAULT 0,
    "bracketPosition" INTEGER,
    "nextMatchId" TEXT,
    "isThirdPlaceMatch" BOOLEAN NOT NULL DEFAULT false,
    "timeExtensionMinutes" INTEGER,
    "timeExtensionGrantedAt" TIMESTAMP(3),
    "timeExtensionGrantedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentMatchResultOverride" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "overriddenById" TEXT NOT NULL,
    "previousWinnerId" TEXT,
    "previousResult" "MatchResultType",
    "newWinnerId" TEXT,
    "newResult" "MatchResultType" NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentMatchResultOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentStanding" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "matchPoints" INTEGER NOT NULL DEFAULT 0,
    "matchWins" INTEGER NOT NULL DEFAULT 0,
    "matchLosses" INTEGER NOT NULL DEFAULT 0,
    "matchDraws" INTEGER NOT NULL DEFAULT 0,
    "gameWins" INTEGER NOT NULL DEFAULT 0,
    "gameLosses" INTEGER NOT NULL DEFAULT 0,
    "omwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ogwPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isDropped" BOOLEAN NOT NULL DEFAULT false,
    "droppedAfterRound" INTEGER,
    "finalPlacement" INTEGER,
    "eliminationWins" INTEGER NOT NULL DEFAULT 0,
    "eliminationLosses" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TournamentStanding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentActionHistory" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT,
    "actionType" "TournamentActionType" NOT NULL,
    "actionData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentActionHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentStaff" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roles" "TournamentRole"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentStaff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentMatchIncident" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "reportedById" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentMatchIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchChatMessage" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reportableType" "ReportableType" NOT NULL,
    "reportableId" TEXT NOT NULL,
    "reason" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ability" (
    "id" TEXT NOT NULL,
    "keyEn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AbilityTranslation" (
    "id" TEXT NOT NULL,
    "abilityId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "AbilityTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subtype" (
    "id" TEXT NOT NULL,
    "keyEn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subtype_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubtypeTranslation" (
    "id" TEXT NOT NULL,
    "subtypeId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "SubtypeTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelRoom" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guestId" TEXT,
    "format" "DeckFormat" NOT NULL,
    "matchFormat" "MatchFormat" NOT NULL DEFAULT 'BO1',
    "allowSpectators" BOOLEAN NOT NULL DEFAULT false,
    "spectatorCanSeeHands" BOOLEAN NOT NULL DEFAULT false,
    "trainingMode" BOOLEAN NOT NULL DEFAULT false,
    "revealedHands" BOOLEAN NOT NULL DEFAULT false,
    "status" "DuelRoomStatus" NOT NULL DEFAULT 'WAITING',
    "winnerId" TEXT,
    "player1Wins" INTEGER NOT NULL DEFAULT 0,
    "player2Wins" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "currentGameNumber" INTEGER NOT NULL DEFAULT 1,
    "matchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "DuelRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelGameResult" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "gameNumber" INTEGER NOT NULL,
    "winnerId" TEXT,
    "firstPlayer" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelGameResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelGameState" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "player1State" JSONB NOT NULL,
    "player1DeckId" TEXT,
    "player2State" JSONB NOT NULL,
    "player2DeckId" TEXT,
    "previousPlayer1DeckId" TEXT,
    "previousPlayer2DeckId" TEXT,
    "player1Ready" BOOLEAN NOT NULL DEFAULT false,
    "player2Ready" BOOLEAN NOT NULL DEFAULT false,
    "currentTurn" INTEGER NOT NULL DEFAULT 1,
    "activePlayer" INTEGER NOT NULL DEFAULT 1,
    "phase" TEXT NOT NULL DEFAULT 'starting',
    "victoryClaimBy" INTEGER,
    "drawClaimBy" INTEGER,
    "activeActionCard" JSONB,
    "tossMethod" TEXT,
    "firstPlayer" INTEGER,
    "tossCompletedAt" TIMESTAMP(3),
    "player1TrackingSessionId" TEXT,
    "player2TrackingSessionId" TEXT,
    "player1TrackingMatchId" TEXT,
    "player2TrackingMatchId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DuelGameState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelHistory" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "turn" INTEGER NOT NULL,
    "actionType" "DuelActionType" NOT NULL,
    "actionData" JSONB NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelChatMessage" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuelSpectator" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DuelSpectator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "creatorName" TEXT NOT NULL,
    "description" TEXT,
    "youtubeUrl" TEXT,
    "twitchUrl" TEXT,
    "logoUrl" TEXT,
    "languages" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreatorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorFollow" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreatorFollow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Set_setCode_key" ON "Set"("setCode");

-- CreateIndex
CREATE INDEX "Set_number_idx" ON "Set"("number");

-- CreateIndex
CREATE INDEX "SetTranslation_language_idx" ON "SetTranslation"("language");

-- CreateIndex
CREATE UNIQUE INDEX "SetTranslation_setId_language_key" ON "SetTranslation"("setId", "language");

-- CreateIndex
CREATE INDEX "Card_globalId_idx" ON "Card"("globalId");

-- CreateIndex
CREATE INDEX "Card_colors_idx" ON "Card"("colors");

-- CreateIndex
CREATE INDEX "Card_rarity_idx" ON "Card"("rarity");

-- CreateIndex
CREATE INDEX "Card_type_idx" ON "Card"("type");

-- CreateIndex
CREATE INDEX "Card_cost_idx" ON "Card"("cost");

-- CreateIndex
CREATE UNIQUE INDEX "Card_setCode_number_variant_key" ON "Card"("setCode", "number", "variant");

-- CreateIndex
CREATE INDEX "CardTranslation_language_idx" ON "CardTranslation"("language");

-- CreateIndex
CREATE INDEX "CardTranslation_name_idx" ON "CardTranslation"("name");

-- CreateIndex
CREATE INDEX "CardTranslation_fullName_idx" ON "CardTranslation"("fullName");

-- CreateIndex
CREATE UNIQUE INDEX "CardTranslation_cardId_language_key" ON "CardTranslation"("cardId", "language");

-- CreateIndex
CREATE INDEX "CardMarketPrice_cardId_idx" ON "CardMarketPrice"("cardId");

-- CreateIndex
CREATE INDEX "CardMarketPrice_language_idx" ON "CardMarketPrice"("language");

-- CreateIndex
CREATE UNIQUE INDEX "CardMarketPrice_cardId_language_key" ON "CardMarketPrice"("cardId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_discordId_key" ON "User"("discordId");

-- CreateIndex
CREATE INDEX "User_username_idx" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_discordId_idx" ON "User"("discordId");

-- CreateIndex
CREATE INDEX "User_isDeleted_idx" ON "User"("isDeleted");

-- CreateIndex
CREATE UNIQUE INDEX "Team_creatorId_key" ON "Team"("creatorId");

-- CreateIndex
CREATE INDEX "Team_tag_idx" ON "Team"("tag");

-- CreateIndex
CREATE INDEX "Team_isRecruiting_idx" ON "Team"("isRecruiting");

-- CreateIndex
CREATE INDEX "Team_isPrivate_idx" ON "Team"("isPrivate");

-- CreateIndex
CREATE INDEX "Team_createdAt_idx" ON "Team"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Team_tag_tagNumber_key" ON "Team"("tag", "tagNumber");

-- CreateIndex
CREATE INDEX "TeamMember_userId_idx" ON "TeamMember"("userId");

-- CreateIndex
CREATE INDEX "TeamMember_teamId_idx" ON "TeamMember"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_teamId_userId_key" ON "TeamMember"("teamId", "userId");

-- CreateIndex
CREATE INDEX "TeamApplication_userId_idx" ON "TeamApplication"("userId");

-- CreateIndex
CREATE INDEX "TeamApplication_teamId_idx" ON "TeamApplication"("teamId");

-- CreateIndex
CREATE INDEX "TeamApplication_status_idx" ON "TeamApplication"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TeamApplication_teamId_userId_key" ON "TeamApplication"("teamId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamInvite_code_key" ON "TeamInvite"("code");

-- CreateIndex
CREATE INDEX "TeamInvite_code_idx" ON "TeamInvite"("code");

-- CreateIndex
CREATE INDEX "TeamInvite_teamId_idx" ON "TeamInvite"("teamId");

-- CreateIndex
CREATE INDEX "TeamApplicationQuestion_teamId_order_idx" ON "TeamApplicationQuestion"("teamId", "order");

-- CreateIndex
CREATE INDEX "TeamApplicationAnswer_applicationId_idx" ON "TeamApplicationAnswer"("applicationId");

-- CreateIndex
CREATE INDEX "TeamApplicationAnswer_questionId_idx" ON "TeamApplicationAnswer"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamApplicationAnswer_applicationId_questionId_key" ON "TeamApplicationAnswer"("applicationId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "Deck_sessionsShareToken_key" ON "Deck"("sessionsShareToken");

-- CreateIndex
CREATE INDEX "Deck_userId_idx" ON "Deck"("userId");

-- CreateIndex
CREATE INDEX "Deck_format_idx" ON "Deck"("format");

-- CreateIndex
CREATE INDEX "Deck_isPublic_idx" ON "Deck"("isPublic");

-- CreateIndex
CREATE INDEX "Deck_isOfficial_idx" ON "Deck"("isOfficial");

-- CreateIndex
CREATE INDEX "DeckLike_deckId_idx" ON "DeckLike"("deckId");

-- CreateIndex
CREATE INDEX "DeckLike_userId_idx" ON "DeckLike"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DeckLike_deckId_userId_key" ON "DeckLike"("deckId", "userId");

-- CreateIndex
CREATE INDEX "DeckCard_deckId_idx" ON "DeckCard"("deckId");

-- CreateIndex
CREATE INDEX "DeckCard_deckId_isSideboard_idx" ON "DeckCard"("deckId", "isSideboard");

-- CreateIndex
CREATE UNIQUE INDEX "DeckCard_deckId_cardId_isSideboard_key" ON "DeckCard"("deckId", "cardId", "isSideboard");

-- CreateIndex
CREATE INDEX "DeckPlaySession_deckId_idx" ON "DeckPlaySession"("deckId");

-- CreateIndex
CREATE INDEX "DeckPlaySession_createdAt_idx" ON "DeckPlaySession"("createdAt");

-- CreateIndex
CREATE INDEX "DeckPlaySession_tournamentId_idx" ON "DeckPlaySession"("tournamentId");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_sessionId_idx" ON "DeckPlayMatch"("sessionId");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_createdAt_idx" ON "DeckPlayMatch"("createdAt");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_tournamentMatchId_idx" ON "DeckPlayMatch"("tournamentMatchId");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_createdById_idx" ON "DeckPlayMatch"("createdById");

-- CreateIndex
CREATE INDEX "DeckPlayMatch_duelRoomId_idx" ON "DeckPlayMatch"("duelRoomId");

-- CreateIndex
CREATE INDEX "DeckPlayGame_matchId_idx" ON "DeckPlayGame"("matchId");

-- CreateIndex
CREATE INDEX "DeckPlayGame_createdAt_idx" ON "DeckPlayGame"("createdAt");

-- CreateIndex
CREATE INDEX "TournamentDeck_originalDeckId_idx" ON "TournamentDeck"("originalDeckId");

-- CreateIndex
CREATE INDEX "TournamentDeckCard_tournamentDeckId_idx" ON "TournamentDeckCard"("tournamentDeckId");

-- CreateIndex
CREATE INDEX "TournamentDeckCard_cardId_idx" ON "TournamentDeckCard"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentDeckCard_tournamentDeckId_cardId_isSideboard_key" ON "TournamentDeckCard"("tournamentDeckId", "cardId", "isSideboard");

-- CreateIndex
CREATE INDEX "UserCardCollection_userId_idx" ON "UserCardCollection"("userId");

-- CreateIndex
CREATE INDEX "UserCardCollection_cardId_idx" ON "UserCardCollection"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCardCollection_userId_cardId_key" ON "UserCardCollection"("userId", "cardId");

-- CreateIndex
CREATE INDEX "UserRanking_format_eloRanked_idx" ON "UserRanking"("format", "eloRanked");

-- CreateIndex
CREATE INDEX "UserRanking_format_eloUnranked_idx" ON "UserRanking"("format", "eloUnranked");

-- CreateIndex
CREATE UNIQUE INDEX "UserRanking_userId_format_key" ON "UserRanking"("userId", "format");

-- CreateIndex
CREATE INDEX "Tournament_status_isPublic_startDate_idx" ON "Tournament"("status", "isPublic", "startDate");

-- CreateIndex
CREATE INDEX "Tournament_creatorId_idx" ON "Tournament"("creatorId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentParticipant_tournamentDeckId_key" ON "TournamentParticipant"("tournamentDeckId");

-- CreateIndex
CREATE INDEX "TournamentParticipant_tournamentId_role_status_idx" ON "TournamentParticipant"("tournamentId", "role", "status");

-- CreateIndex
CREATE INDEX "TournamentParticipant_userId_idx" ON "TournamentParticipant"("userId");

-- CreateIndex
CREATE INDEX "TournamentParticipant_tournamentDeckId_idx" ON "TournamentParticipant"("tournamentDeckId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentParticipant_tournamentId_userId_role_key" ON "TournamentParticipant"("tournamentId", "userId", "role");

-- CreateIndex
CREATE INDEX "TournamentRound_tournamentId_roundNumber_idx" ON "TournamentRound"("tournamentId", "roundNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentRound_tournamentId_roundNumber_key" ON "TournamentRound"("tournamentId", "roundNumber");

-- CreateIndex
CREATE INDEX "TournamentMatch_roundId_idx" ON "TournamentMatch"("roundId");

-- CreateIndex
CREATE INDEX "TournamentMatch_tournamentId_idx" ON "TournamentMatch"("tournamentId");

-- CreateIndex
CREATE INDEX "TournamentMatch_player1Id_idx" ON "TournamentMatch"("player1Id");

-- CreateIndex
CREATE INDEX "TournamentMatch_player2Id_idx" ON "TournamentMatch"("player2Id");

-- CreateIndex
CREATE INDEX "TournamentMatch_status_idx" ON "TournamentMatch"("status");

-- CreateIndex
CREATE INDEX "TournamentMatch_nextMatchId_idx" ON "TournamentMatch"("nextMatchId");

-- CreateIndex
CREATE INDEX "TournamentMatchResultOverride_matchId_idx" ON "TournamentMatchResultOverride"("matchId");

-- CreateIndex
CREATE INDEX "TournamentMatchResultOverride_overriddenById_idx" ON "TournamentMatchResultOverride"("overriddenById");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStanding_participantId_key" ON "TournamentStanding"("participantId");

-- CreateIndex
CREATE INDEX "TournamentStanding_tournamentId_matchPoints_idx" ON "TournamentStanding"("tournamentId", "matchPoints");

-- CreateIndex
CREATE INDEX "TournamentStanding_participantId_idx" ON "TournamentStanding"("participantId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStanding_tournamentId_participantId_key" ON "TournamentStanding"("tournamentId", "participantId");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_tournamentId_createdAt_idx" ON "TournamentActionHistory"("tournamentId", "createdAt");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_userId_idx" ON "TournamentActionHistory"("userId");

-- CreateIndex
CREATE INDEX "TournamentActionHistory_actionType_idx" ON "TournamentActionHistory"("actionType");

-- CreateIndex
CREATE INDEX "TournamentStaff_tournamentId_idx" ON "TournamentStaff"("tournamentId");

-- CreateIndex
CREATE INDEX "TournamentStaff_userId_idx" ON "TournamentStaff"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentStaff_tournamentId_userId_key" ON "TournamentStaff"("tournamentId", "userId");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_matchId_idx" ON "TournamentMatchIncident"("matchId");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_reportedById_idx" ON "TournamentMatchIncident"("reportedById");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_resolvedById_idx" ON "TournamentMatchIncident"("resolvedById");

-- CreateIndex
CREATE INDEX "TournamentMatchIncident_resolved_idx" ON "TournamentMatchIncident"("resolved");

-- CreateIndex
CREATE INDEX "MatchChatMessage_matchId_createdAt_idx" ON "MatchChatMessage"("matchId", "createdAt");

-- CreateIndex
CREATE INDEX "MatchChatMessage_senderId_idx" ON "MatchChatMessage"("senderId");

-- CreateIndex
CREATE INDEX "Report_reportableType_reportableId_idx" ON "Report"("reportableType", "reportableId");

-- CreateIndex
CREATE INDEX "Report_reporterId_idx" ON "Report"("reporterId");

-- CreateIndex
CREATE INDEX "Report_status_idx" ON "Report"("status");

-- CreateIndex
CREATE INDEX "Report_createdAt_idx" ON "Report"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Ability_keyEn_key" ON "Ability"("keyEn");

-- CreateIndex
CREATE INDEX "AbilityTranslation_language_idx" ON "AbilityTranslation"("language");

-- CreateIndex
CREATE INDEX "AbilityTranslation_name_idx" ON "AbilityTranslation"("name");

-- CreateIndex
CREATE UNIQUE INDEX "AbilityTranslation_abilityId_language_key" ON "AbilityTranslation"("abilityId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "Subtype_keyEn_key" ON "Subtype"("keyEn");

-- CreateIndex
CREATE INDEX "SubtypeTranslation_language_idx" ON "SubtypeTranslation"("language");

-- CreateIndex
CREATE INDEX "SubtypeTranslation_name_idx" ON "SubtypeTranslation"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SubtypeTranslation_subtypeId_language_key" ON "SubtypeTranslation"("subtypeId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "DuelRoom_code_key" ON "DuelRoom"("code");

-- CreateIndex
CREATE INDEX "DuelRoom_code_idx" ON "DuelRoom"("code");

-- CreateIndex
CREATE INDEX "DuelRoom_hostId_idx" ON "DuelRoom"("hostId");

-- CreateIndex
CREATE INDEX "DuelRoom_guestId_idx" ON "DuelRoom"("guestId");

-- CreateIndex
CREATE INDEX "DuelRoom_status_idx" ON "DuelRoom"("status");

-- CreateIndex
CREATE INDEX "DuelRoom_status_lastActivityAt_idx" ON "DuelRoom"("status", "lastActivityAt");

-- CreateIndex
CREATE INDEX "DuelRoom_matchId_idx" ON "DuelRoom"("matchId");

-- CreateIndex
CREATE INDEX "DuelGameResult_roomId_idx" ON "DuelGameResult"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX "DuelGameResult_roomId_gameNumber_key" ON "DuelGameResult"("roomId", "gameNumber");

-- CreateIndex
CREATE UNIQUE INDEX "DuelGameState_roomId_key" ON "DuelGameState"("roomId");

-- CreateIndex
CREATE INDEX "DuelGameState_roomId_idx" ON "DuelGameState"("roomId");

-- CreateIndex
CREATE INDEX "DuelHistory_roomId_turn_idx" ON "DuelHistory"("roomId", "turn");

-- CreateIndex
CREATE INDEX "DuelHistory_roomId_timestamp_idx" ON "DuelHistory"("roomId", "timestamp");

-- CreateIndex
CREATE INDEX "DuelHistory_playerId_idx" ON "DuelHistory"("playerId");

-- CreateIndex
CREATE INDEX "DuelChatMessage_roomId_createdAt_idx" ON "DuelChatMessage"("roomId", "createdAt");

-- CreateIndex
CREATE INDEX "DuelChatMessage_senderId_idx" ON "DuelChatMessage"("senderId");

-- CreateIndex
CREATE INDEX "DuelSpectator_roomId_idx" ON "DuelSpectator"("roomId");

-- CreateIndex
CREATE INDEX "DuelSpectator_userId_idx" ON "DuelSpectator"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DuelSpectator_roomId_userId_key" ON "DuelSpectator"("roomId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorProfile_userId_key" ON "CreatorProfile"("userId");

-- CreateIndex
CREATE INDEX "CreatorProfile_creatorName_idx" ON "CreatorProfile"("creatorName");

-- CreateIndex
CREATE INDEX "CreatorProfile_isActive_idx" ON "CreatorProfile"("isActive");

-- CreateIndex
CREATE INDEX "CreatorProfile_createdAt_idx" ON "CreatorProfile"("createdAt");

-- CreateIndex
CREATE INDEX "CreatorFollow_userId_idx" ON "CreatorFollow"("userId");

-- CreateIndex
CREATE INDEX "CreatorFollow_creatorId_idx" ON "CreatorFollow"("creatorId");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorFollow_userId_creatorId_key" ON "CreatorFollow"("userId", "creatorId");

-- AddForeignKey
ALTER TABLE "SetTranslation" ADD CONSTRAINT "SetTranslation_setId_fkey" FOREIGN KEY ("setId") REFERENCES "Set"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_setCode_fkey" FOREIGN KEY ("setCode") REFERENCES "Set"("setCode") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardTranslation" ADD CONSTRAINT "CardTranslation_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardMarketPrice" ADD CONSTRAINT "CardMarketPrice_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplication" ADD CONSTRAINT "TeamApplication_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplication" ADD CONSTRAINT "TeamApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamInvite" ADD CONSTRAINT "TeamInvite_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamInvite" ADD CONSTRAINT "TeamInvite_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplicationQuestion" ADD CONSTRAINT "TeamApplicationQuestion_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplicationAnswer" ADD CONSTRAINT "TeamApplicationAnswer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "TeamApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamApplicationAnswer" ADD CONSTRAINT "TeamApplicationAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "TeamApplicationQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckLike" ADD CONSTRAINT "DeckLike_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckLike" ADD CONSTRAINT "DeckLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckCard" ADD CONSTRAINT "DeckCard_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckCard" ADD CONSTRAINT "DeckCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlaySession" ADD CONSTRAINT "DeckPlaySession_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlaySession" ADD CONSTRAINT "DeckPlaySession_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "DeckPlaySession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayMatch" ADD CONSTRAINT "DeckPlayMatch_tournamentMatchId_fkey" FOREIGN KEY ("tournamentMatchId") REFERENCES "TournamentMatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckPlayGame" ADD CONSTRAINT "DeckPlayGame_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "DeckPlayMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentDeck" ADD CONSTRAINT "TournamentDeck_originalDeckId_fkey" FOREIGN KEY ("originalDeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentDeckCard" ADD CONSTRAINT "TournamentDeckCard_tournamentDeckId_fkey" FOREIGN KEY ("tournamentDeckId") REFERENCES "TournamentDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentDeckCard" ADD CONSTRAINT "TournamentDeckCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCardCollection" ADD CONSTRAINT "UserCardCollection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCardCollection" ADD CONSTRAINT "UserCardCollection_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRanking" ADD CONSTRAINT "UserRanking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_tournamentDeckId_fkey" FOREIGN KEY ("tournamentDeckId") REFERENCES "TournamentDeck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_checkedInById_fkey" FOREIGN KEY ("checkedInById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentRound" ADD CONSTRAINT "TournamentRound_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_timeExtensionGrantedById_fkey" FOREIGN KEY ("timeExtensionGrantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "TournamentRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatch" ADD CONSTRAINT "TournamentMatch_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "TournamentMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchResultOverride" ADD CONSTRAINT "TournamentMatchResultOverride_overriddenById_fkey" FOREIGN KEY ("overriddenById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStanding" ADD CONSTRAINT "TournamentStanding_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStanding" ADD CONSTRAINT "TournamentStanding_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "TournamentParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentActionHistory" ADD CONSTRAINT "TournamentActionHistory_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentActionHistory" ADD CONSTRAINT "TournamentActionHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStaff" ADD CONSTRAINT "TournamentStaff_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentStaff" ADD CONSTRAINT "TournamentStaff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "TournamentMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentMatchIncident" ADD CONSTRAINT "TournamentMatchIncident_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchChatMessage" ADD CONSTRAINT "MatchChatMessage_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "TournamentMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchChatMessage" ADD CONSTRAINT "MatchChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbilityTranslation" ADD CONSTRAINT "AbilityTranslation_abilityId_fkey" FOREIGN KEY ("abilityId") REFERENCES "Ability"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubtypeTranslation" ADD CONSTRAINT "SubtypeTranslation_subtypeId_fkey" FOREIGN KEY ("subtypeId") REFERENCES "Subtype"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelRoom" ADD CONSTRAINT "DuelRoom_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameResult" ADD CONSTRAINT "DuelGameResult_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameResult" ADD CONSTRAINT "DuelGameResult_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player1DeckId_fkey" FOREIGN KEY ("player1DeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelGameState" ADD CONSTRAINT "DuelGameState_player2DeckId_fkey" FOREIGN KEY ("player2DeckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelHistory" ADD CONSTRAINT "DuelHistory_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelHistory" ADD CONSTRAINT "DuelHistory_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelChatMessage" ADD CONSTRAINT "DuelChatMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelChatMessage" ADD CONSTRAINT "DuelChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelSpectator" ADD CONSTRAINT "DuelSpectator_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "DuelRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuelSpectator" ADD CONSTRAINT "DuelSpectator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorProfile" ADD CONSTRAINT "CreatorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorFollow" ADD CONSTRAINT "CreatorFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorFollow" ADD CONSTRAINT "CreatorFollow_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;


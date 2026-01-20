import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDuelSocket } from '../hooks/useDuelSocket';
import { deckService } from '../services/deckService';
import * as duelService from '../services/duelService';
import type { DuelRoom, TossResult } from '../types/duel.types';
import { getPlayerDisplayName } from '../types/duel.types';
import type { DeckSummary } from '../types/deck.types';
import {
  Loader2,
  ArrowLeft,
  X,
  Eye,
  LogOut,
  Lightbulb,
} from 'lucide-react';

// New components
import { PhaseProgressBar } from '../components/duel/PhaseProgressBar';
import { RoomCodeBadge } from '../components/duel/RoomCodeBadge';
import { PlayerBattleCard } from '../components/duel/PlayerBattleCard';
import { DeckSelectorInline } from '../components/duel/DeckSelectorInline';
import { TossPanel } from '../components/duel/TossPanel';

export function DuelRoomPage() {
  const { code } = useParams<{ code: string }>();
  const { t, language } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Room state
  const [room, setRoom] = useState<DuelRoom | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [spectators, setSpectators] = useState<{ id: string; username: string | null; discordUsername: string | null }[]>([]);

  // Deck selection state
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [selectedDeckInfo, setSelectedDeckInfo] = useState<{ id: string; name: string; colors: string[] } | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [hostReady, setHostReady] = useState(false);
  const [guestReady, setGuestReady] = useState(false);

  // Toss state
  const [tossResult, setTossResult] = useState<TossResult | null>(null);

  // Tips carousel state
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const tipKeys = [
    'multiSelect',
    'targetOpponent',
    'handDragDrop',
    'inkShortcuts',
    'handNavigation',
    'damageMarker',
    'rightClickZoom',
    'displayOptions',
    'deckMenu',
    'quickTap',
    'inkReveal',
  ] as const;

  // Rotate tips every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % tipKeys.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [tipKeys.length]);

  // Determine user's role in room (declared early for use in socket events)
  const isHost = room?.host.id === user?.id;
  const isGuest = room?.guest?.id === user?.id;
  const isPlayer = isHost || isGuest;
  const canJoin = room?.status === 'WAITING' && !room.guest && !isHost && isAuthenticated;
  const hasDeckSelected = isHost ? !!room?.hostDeckId : !!room?.guestDeckId;
  const myPlayerNumber: 1 | 2 = isHost ? 1 : 2;

  // Socket connection
  const {
    isConnected,
    myRole,
    currentRoomId,
    leaveRoom: socketLeaveRoom,
  } = useDuelSocket({
    roomCode: code,
    events: {
      onPlayerJoined: (player, role) => {
        setRoom((prev) => {
          if (!prev) return null;
          if (role === 'guest') {
            return { ...prev, guest: player };
          }
          return prev;
        });
        const roleText = role === 'host' ? t.duel.notifications.host : t.duel.notifications.guest;
        showToast(t.duel.notifications.playerJoinedAs.replace('{{player}}', getPlayerDisplayName(player, 'A player', t.duel.lobby.deletedUser)).replace('{{role}}', roleText), 'info');
      },
      onPlayerLeft: (_playerId, role) => {
        setRoom((prev) => {
          if (!prev) return null;
          if (role === 'guest') {
            return { ...prev, guest: null, guestDeckId: null };
          }
          return prev;
        });
        setGuestReady(false);
        showToast(t.duel.notifications.playerLeft, 'info');
      },
      onDeckSelected: (data) => {
        setRoom((prev) => {
          if (!prev) return null;
          if (data.playerNumber === 1) {
            return { ...prev, hostDeckId: data.deck.id, hostDeck: data.deck };
          } else {
            return { ...prev, guestDeckId: data.deck.id, guestDeck: data.deck };
          }
        });
      },
      onPlayerReady: (data) => {
        if (data.playerNumber === 1) {
          setHostReady(true);
        } else {
          setGuestReady(true);
        }
      },
      onPlayerUnready: (data) => {
        if (data.playerNumber === 1) {
          setHostReady(false);
        } else {
          setGuestReady(false);
        }
      },
      onTossResult: (result) => {
        setTossResult(result);
      },
      onRoomStatusChanged: (status) => {
        setRoom((prev) => {
          if (!prev) return null;
          return { ...prev, status };
        });
        // Fallback redirect for multi-instance sync: if status becomes a game status, navigate
        if (status === 'STARTING_HANDS' || status === 'IN_PROGRESS' || status === 'MULLIGAN') {
          navigate(`/duel/${code}/game`);
        }
      },
      onGameStarted: () => {
        navigate(`/duel/${code}/game`);
      },
      onSpectatorJoined: (data) => {
        setSpectators((prev) => {
          // Avoid duplicates
          if (prev.some((s) => s.id === data.spectator.id)) return prev;
          return [...prev, data.spectator];
        });
        showToast(t.duel.notifications.spectatorJoined.replace('{{spectator}}', getPlayerDisplayName(data.spectator, 'A spectator', t.duel.lobby.deletedUser)), 'info');
      },
      onSpectatorLeft: (data) => {
        setSpectators((prev) => prev.filter((s) => s.id !== data.spectatorId));
      },
      onRoomClosed: () => {
        showToast(t.duel.notifications.roomClosed || 'Room has been closed by the host', 'info');
        // Invalidate active rooms cache so lobby page shows updated list
        queryClient.invalidateQueries({ queryKey: ['duel-active-rooms'] });
        navigate('/duel');
      },
      onError: (err) => {
        showToast(err.message || t.duel.notifications.errorOccurred, 'error');
      },
    },
  });

  // Fetch room data
  useEffect(() => {
    if (!code) return;

    const fetchRoom = async () => {
      setIsLoading(true);
      try {
        const roomData = await duelService.getRoomByCode(code);
        setRoom(roomData);
        setSpectators(roomData.spectators || []);

        // If game already started, redirect to game page
        if (
          roomData.status === 'IN_PROGRESS' ||
          roomData.status === 'STARTING_HANDS' ||
          roomData.status === 'MULLIGAN'
        ) {
          navigate(`/duel/${code}/game`);
        }
      } catch {
        showToast(t.duel.notifications.roomNotFound, 'error');
        navigate('/duel');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoom();
  }, [code, navigate, showToast, t.duel.notifications.roomNotFound]);

  // Fetch user's decks
  const { data: userDecksResponse, isLoading: loadingDecks } = useQuery({
    queryKey: ['user-decks', language],
    queryFn: () => deckService.getAllDecks({ limit: 100 }),
    enabled: isAuthenticated && myRole !== 'spectator',
  });

  // Fetch team decks
  const { data: teamDecksResponse, isLoading: loadingTeamDecks } = useQuery({
    queryKey: ['team-decks-for-duel', language, room?.format],
    queryFn: () => deckService.getTeamDecksForUser({ limit: 100 }),
    enabled: isAuthenticated && myRole !== 'spectator',
  });

  // Helper to filter decks by format and card count
  const filterEligibleDecks = (decks: DeckSummary[] | undefined): DeckSummary[] => {
    if (!decks || !room) return [];
    return decks.filter((deck: DeckSummary) => {
      // Deck format compatibility:
      // - CORE room: only CORE decks
      // - INFINITY room: both CORE and INFINITY decks (CORE is a subset of INFINITY)
      const isFormatCompatible = room.format === 'INFINITY'
        ? (deck.format === 'CORE' || deck.format === 'INFINITY')
        : deck.format === room.format;
      if (!isFormatCompatible) return false;
      // Deck must have at least 60 cards (main deck)
      return (deck.totalCards ?? 0) >= 60;
    });
  };

  // Filter decks by room format and minimum card count
  const eligibleDecks = filterEligibleDecks(userDecksResponse?.decks);
  const eligibleTeamDecks = filterEligibleDecks(teamDecksResponse?.decks);

  // Join room as guest
  const joinMutation = useMutation({
    mutationFn: () => duelService.joinRoomByCode(code!),
    onSuccess: (updatedRoom) => {
      setRoom(updatedRoom);
      showToast(t.duel.notifications.joinedRoom, 'success');
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.failedToJoin, 'error');
    },
  });

  // Select deck
  const selectDeckMutation = useMutation({
    mutationFn: (deckId: string) => duelService.selectDeck(currentRoomId!, deckId),
    onSuccess: (result) => {
      setSelectedDeckInfo({ id: result.deckInfo.id, name: result.deckInfo.name, colors: result.deckInfo.colors });
      setRoom((prev) => {
        if (!prev) return null;
        if (result.playerNumber === 1) {
          return { ...prev, hostDeckId: result.deckInfo.id, hostDeck: result.deckInfo };
        } else {
          return { ...prev, guestDeckId: result.deckInfo.id, guestDeck: result.deckInfo };
        }
      });
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.failedToSelectDeck, 'error');
    },
  });

  // Set ready
  const readyMutation = useMutation({
    mutationFn: () => duelService.setReady(currentRoomId!),
    onSuccess: () => {
      setIsReady(true);
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.failedToSetReady, 'error');
    },
  });

  // Cancel ready
  const cancelReadyMutation = useMutation({
    mutationFn: () => duelService.cancelReady(currentRoomId!),
    onSuccess: () => {
      setIsReady(false);
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Leave room
  const leaveMutation = useMutation({
    mutationFn: () => duelService.leaveRoom(currentRoomId!),
    onSuccess: () => {
      socketLeaveRoom();
      // Invalidate active rooms cache so lobby page shows updated list
      queryClient.invalidateQueries({ queryKey: ['duel-active-rooms'] });
      navigate('/duel');
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.failedToLeave, 'error');
    },
  });

  // Close room (host only)
  const closeMutation = useMutation({
    mutationFn: () => duelService.closeRoom(currentRoomId!),
    onSuccess: () => {
      socketLeaveRoom();
      // Invalidate active rooms cache so lobby page shows updated list
      queryClient.invalidateQueries({ queryKey: ['duel-active-rooms'] });
      navigate('/duel');
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.failedToClose, 'error');
    },
  });

  // Process toss (host only)
  const tossMutation = useMutation({
    mutationFn: ({ method, firstPlayer }: { method: 'random' | 'manual'; firstPlayer?: 1 | 2 }) =>
      duelService.processToss(currentRoomId!, method, firstPlayer),
    onSuccess: (result) => {
      setTossResult({ method: 'random', firstPlayer: result.firstPlayer });
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Prepare next game (BO3/BO5)
  const nextGameMutation = useMutation({
    mutationFn: () => duelService.prepareNextGame(currentRoomId!),
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Back to deck selection (from TOSS, host only)
  const backToDeckSelectionMutation = useMutation({
    mutationFn: () => duelService.backToDeckSelection(currentRoomId!),
    onSuccess: () => {
      setIsReady(false);
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Handle deck selection
  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    selectDeckMutation.mutate(deckId);
  };

  // Handle toss
  const handleToss = (method: 'random' | 'manual', firstPlayer?: 1 | 2) => {
    tossMutation.mutate({ method, firstPlayer });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  // Room not found
  if (!room) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center animate-slide-up">
            <X className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">{t.duel.room.roomNotFound}</h2>
            <button
              onClick={() => navigate('/duel')}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              {t.duel.room.backToLobby}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Get deck info for players
  const hostDeck = room.hostDeck || (selectedDeckInfo && isHost ? selectedDeckInfo : null);
  const guestDeck = room.guestDeck || (selectedDeckInfo && isGuest ? selectedDeckInfo : null);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO title={`Duel Room ${code}`} description="Duel room" path={`/duel/${code}`} />
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-4xl">
        {/* Top bar: Back + Connection status */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/duel')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">{t.duel.room.backToLobby}</span>
          </button>
          <div className="flex items-center gap-3">
            {spectators.length > 0 && (
              <div className="relative group">
                <span className="flex items-center gap-1 text-gray-500 text-sm cursor-default">
                  <Eye className="w-4 h-4" />
                  {spectators.length}
                </span>
                {/* Tooltip with spectator names */}
                <div className="absolute right-0 top-full mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-2 px-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 min-w-max">
                  <p className="text-xs text-gray-400 mb-1">{t.duel.room.spectators || 'Spectators'}</p>
                  <ul className="space-y-1">
                    {spectators.map((spectator) => (
                      <li key={spectator.id} className="text-sm text-white">
                        {getPlayerDisplayName(spectator, 'Unknown', t.duel.lobby.deletedUser)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-gray-500 text-sm hidden sm:inline">
                {isConnected ? t.duel.room.connected : t.duel.room.disconnected}
              </span>
            </div>
          </div>
        </div>

        {/* Phase Progress Bar */}
        <div className="mb-8">
          <PhaseProgressBar currentStatus={room.status} />
        </div>

        {/* Room Info Badges */}
        <div className="flex justify-center gap-3 mb-6">
          {/* Format Badge */}
          <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm font-medium">
            {room.format}
          </span>
          {/* Match Format Badge */}
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            room.matchFormat === 'BO1'
              ? 'bg-gray-500/20 text-gray-300'
              : 'bg-amber-500/20 text-amber-300'
          }`}>
            {t.duel.lobby[(room.matchFormat || 'BO1').toLowerCase() as 'bo1' | 'bo3' | 'bo5'] || room.matchFormat || 'BO1'}
          </span>
          {/* Match Score (if BO3/BO5 and game in progress or between games) */}
          {room.matchFormat && room.matchFormat !== 'BO1' && (room.player1Wins > 0 || room.player2Wins > 0 || room.draws > 0) && (
            <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm font-medium">
              {room.player1Wins} - {room.player2Wins}{room.draws > 0 ? ` (${room.draws} ${t.duel.draw?.result || 'Draw'})` : ''}
            </span>
          )}
        </div>

        {/* VS Battle Section */}
        <div className="relative mb-8">
          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 md:gap-6 items-center">
            {/* Host Card */}
            <PlayerBattleCard
              player={room.host}
              isHost={true}
              isReady={hostReady}
              deck={hostDeck}
              isCurrentUser={isHost}
              hasSelectedDeck={!!room.hostDeckId}
              deckChangedWarning={room.previousHostDeckId !== null && room.previousHostDeckId !== undefined && room.hostDeckId !== room.previousHostDeckId}
            />

            {/* VS Divider */}
            <div className="hidden md:flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white/20 animate-vs-pulse">VS</span>
            </div>

            {/* Guest Card */}
            <PlayerBattleCard
              player={room.guest}
              isHost={false}
              isReady={guestReady}
              deck={guestDeck}
              isCurrentUser={isGuest}
              isWaitingForPlayer={!room.guest}
              onJoin={canJoin ? () => joinMutation.mutate() : undefined}
              isJoining={joinMutation.isPending}
              hasSelectedDeck={!!room.guestDeckId}
              deckChangedWarning={room.previousGuestDeckId !== null && room.previousGuestDeckId !== undefined && room.guestDeckId !== room.previousGuestDeckId}
            />
          </div>
        </div>

        {/* Action Panel - Contextual based on phase */}
        <div className="mb-8">
          {/* DECK_SELECTION: Show inline deck selector */}
          {isPlayer && room.status === 'DECK_SELECTION' && !isReady && (
            <div className="space-y-4">
              <DeckSelectorInline
                myDecks={eligibleDecks}
                teamDecks={eligibleTeamDecks}
                selectedDeckId={selectedDeckId || (hasDeckSelected ? (isHost ? room.hostDeckId : room.guestDeckId) : null)}
                onSelectDeck={handleSelectDeck}
                isLoading={loadingDecks || loadingTeamDecks}
                isSelecting={selectDeckMutation.isPending}
                disabled={isReady}
                format={room.format}
              />

              {/* Ready button when deck is selected */}
              {hasDeckSelected && (
                <div className="flex justify-center animate-slide-up">
                  <button
                    onClick={() => readyMutation.mutate()}
                    disabled={readyMutation.isPending}
                    className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl
                      hover:from-green-600 hover:to-emerald-700 transition-all duration-300
                      shadow-lg shadow-green-500/25 hover:shadow-green-500/40
                      disabled:opacity-50 disabled:cursor-not-allowed
                      flex items-center gap-2"
                  >
                    {readyMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : null}
                    {t.duel.room.readyToPlay}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* DECK_SELECTION: Show waiting message if ready */}
          {isPlayer && room.status === 'DECK_SELECTION' && isReady && (
            <div className="text-center py-6 animate-slide-up space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-green-400 font-medium">
                  {hostReady && guestReady
                    ? t.duel.room.bothReady
                    : t.duel.room.youAreReady}
                </span>
              </div>
              {/* Cancel ready button - only show if opponent is not ready yet */}
              {!(hostReady && guestReady) && (
                <div>
                  <button
                    onClick={() => cancelReadyMutation.mutate()}
                    disabled={cancelReadyMutation.isPending}
                    className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-2 mx-auto"
                  >
                    {cancelReadyMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    {t.duel.room.cancel}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TOSS: Show toss panel */}
          {room.status === 'TOSS' && isPlayer && (
            <TossPanel
              isHost={isHost}
              myPlayerNumber={myPlayerNumber}
              tossResult={tossResult}
              onToss={handleToss}
              isProcessing={tossMutation.isPending}
              onBackToDeckSelection={isHost ? () => backToDeckSelectionMutation.mutate() : undefined}
              isGoingBack={backToDeckSelectionMutation.isPending}
            />
          )}

          {/* WAITING: Show room code prominently */}
          {room.status === 'WAITING' && (
            <div className="text-center">
              <RoomCodeBadge code={code!} showSharePrompt={isHost && !room.guest} />
            </div>
          )}

          {/* BETWEEN_GAMES: Show next game button */}
          {room.status === 'BETWEEN_GAMES' && isPlayer && (
            <div className="text-center">
              <p className="text-gray-400 mb-4">
                {t.duel.gameEnd?.matchScore || 'Score'}: {room.player1Wins} - {room.player2Wins}
                {(room.draws ?? 0) > 0 && ` (${room.draws} ${t.duel.draw?.result || 'Draw'})`}
              </p>
              <button
                onClick={() => nextGameMutation.mutate()}
                disabled={nextGameMutation.isPending}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 mx-auto"
              >
                {nextGameMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : null}
                {t.duel.gameEnd?.nextGame || 'Next Game'}
              </button>
            </div>
          )}
        </div>

        {/* Room Code (always visible but smaller when not WAITING) */}
        {room.status !== 'WAITING' && room.status !== 'BETWEEN_GAMES' && (
          <div className="flex justify-center mb-6">
            <RoomCodeBadge code={code!} />
          </div>
        )}

        {/* Actions: Close/Leave */}
        <div className="flex justify-center gap-4">
          {isHost && room.status !== 'TOSS' && (
            <button
              onClick={() => closeMutation.mutate()}
              disabled={closeMutation.isPending}
              className="px-4 py-2 text-sm text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
            >
              {closeMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <X className="w-4 h-4" />
              )}
              {t.duel.room.closeRoom}
            </button>
          )}
          {isGuest && room.status !== 'TOSS' && (
            <button
              onClick={() => leaveMutation.mutate()}
              disabled={leaveMutation.isPending}
              className="px-4 py-2 text-sm text-gray-400 hover:text-gray-300 transition-colors flex items-center gap-2"
            >
              {leaveMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              {t.duel.room.leaveRoom}
            </button>
          )}
        </div>

        {/* Spectator badge - only show if user is authenticated but not a player */}
        {isAuthenticated && !isPlayer && room.guest && (
          <div className="text-center mt-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800/50 rounded-full text-gray-400 border border-gray-700/50">
              <Eye className="w-4 h-4" />
              {t.duel.room.spectatingGame}
            </div>
          </div>
        )}

        {/* Tips carousel */}
        <div className="mt-8 flex items-center justify-center gap-3 text-sm">
          <Lightbulb className="w-5 h-5 text-yellow-500 flex-shrink-0" />
          <span className="text-yellow-500 font-medium">{t.duel.lobby.tips.title} :</span>
          <span className="text-gray-400 transition-opacity duration-300">
            {t.duel.lobby.tips[tipKeys[currentTipIndex]]}
          </span>
        </div>
      </main>

      <Footer />
    </div>
  );
}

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
  EyeOff,
  LogOut,
  Lightbulb,
  Settings,
  Users,
  UserX,
  Ban,
  BarChart3,
  Swords,
  GraduationCap,
} from 'lucide-react';
import { DeckFormat } from '../types/deck.types';
import type { MatchFormat } from '../types/duel.types';

// New components
import { PhaseProgressBar } from '../components/duel/PhaseProgressBar';
import { RoomCodeBadge } from '../components/duel/RoomCodeBadge';
import { PlayerBattleCard } from '../components/duel/PlayerBattleCard';
import { DeckSelectorInline } from '../components/duel/DeckSelectorInline';
import { SessionSelectorInline } from '../components/duel/SessionSelectorInline';
import { TossPanel } from '../components/duel/TossPanel';

export function DuelRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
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

  // Tracking session state
  // Initialize with AUTO_SESSION_ID by default (will be updated by SessionSelectorInline)
  const [trackingSessionId, setTrackingSessionId] = useState<string | null>('__auto__');

  // Toss state
  const [tossResult, setTossResult] = useState<TossResult | null>(null);

  // Options modal state
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [editingOptions, setEditingOptions] = useState<{
    format: DeckFormat;
    matchFormat: MatchFormat;
    allowSpectators: boolean;
    spectatorCanSeeHands: boolean;
    trainingMode: boolean;
    revealedHands: boolean;
  } | null>(null);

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
    roomId: roomId,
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
            return { ...prev, guest: null, guestDeckId: null, guestDeck: null };
          }
          return prev;
        });
        if (role === 'guest') {
          setGuestReady(false);
          setTossResult(null); // Reset toss since guest left
        }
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
        // Also reset local isReady if this is the current user
        if (data.playerId === user?.id) {
          setIsReady(false);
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
          navigate(`/duel/${roomId}/game`);
        }
      },
      onGameStarted: () => {
        navigate(`/duel/${roomId}/game`);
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
      onSpectatorsKicked: () => {
        // If user is not a player (host or guest), redirect them to the lobby
        if (!isHost && !isGuest) {
          showToast(t.duel.notifications.notAuthorized, 'info');
          navigate('/duel');
        }
      },
      onUserKicked: (data) => {
        // If the current user was kicked, show notification and redirect
        if (data.userId === user?.id) {
          showToast(t.duel.notifications.kickedByHost, 'error');
          navigate('/duel');
        } else {
          // Update local state for other users
          if (data.role === 'spectator') {
            setSpectators((prev) => prev.filter((s) => s.id !== data.userId));
          } else if (data.role === 'guest') {
            setRoom((prev) => {
              if (!prev) return null;
              return { ...prev, guest: null, guestDeckId: null, guestDeck: null, hostDeckId: null, hostDeck: null };
            });
            setGuestReady(false);
            setTossResult(null);
          }
        }
      },
      onDecksReset: () => {
        // Reset all deck selections and ready states
        setRoom((prev) => {
          if (!prev) return null;
          return { ...prev, hostDeckId: null, hostDeck: null, guestDeckId: null, guestDeck: null };
        });
        setSelectedDeckId(null);
        setSelectedDeckInfo(null);
        setIsReady(false);
        setHostReady(false);
        setGuestReady(false);
      },
      onRoomClosed: () => {
        showToast(t.duel.notifications.roomClosed || 'Room has been closed by the host', 'info');
        // Invalidate active rooms cache so lobby page shows updated list
        queryClient.invalidateQueries({ queryKey: ['duel-active-rooms'] });
        navigate('/duel');
      },
      onRoomOptionsChanged: (data) => {
        setRoom((prev) => {
          if (!prev) return null;
          // If decks were reset, also reset deck info in the room
          if (data.decksReset) {
            return {
              ...prev,
              format: data.format as DeckFormat,
              matchFormat: data.matchFormat as MatchFormat,
              allowSpectators: data.allowSpectators,
              spectatorCanSeeHands: data.spectatorCanSeeHands,
              trainingMode: data.trainingMode,
              revealedHands: data.revealedHands,
              hostDeckId: null,
              guestDeckId: null,
              hostDeck: null,
              guestDeck: null,
            };
          }
          return {
            ...prev,
            format: data.format as DeckFormat,
            matchFormat: data.matchFormat as MatchFormat,
            allowSpectators: data.allowSpectators,
            spectatorCanSeeHands: data.spectatorCanSeeHands,
            trainingMode: data.trainingMode,
            revealedHands: data.revealedHands,
          };
        });
        // Reset local state if decks were reset
        if (data.decksReset) {
          setSelectedDeckId(null);
          setSelectedDeckInfo(null);
          setIsReady(false);
          setHostReady(false);
          setGuestReady(false);
          showToast(t.duel.room.deckSelectionReset, 'info');
        } else {
          showToast(t.duel.room.optionsUpdated, 'info');
        }
      },
      onError: (err) => {
        // Translate known error codes
        const errorMessage = err.message === 'NOT_AUTHORIZED'
          ? t.duel.notifications.notAuthorized
          : err.message || t.duel.notifications.errorOccurred;
        showToast(errorMessage, 'error');

        // Redirect to lobby if not authorized
        if (err.message === 'NOT_AUTHORIZED') {
          navigate('/duel');
        }
      },
    },
  });

  // Fetch room data
  useEffect(() => {
    if (!roomId) return;

    const fetchRoom = async () => {
      setIsLoading(true);
      try {
        const roomData = await duelService.getRoomById(roomId);
        setRoom(roomData);
        setSpectators(roomData.spectators || []);

        // If game already started, redirect to game page
        if (
          roomData.status === 'IN_PROGRESS' ||
          roomData.status === 'STARTING_HANDS' ||
          roomData.status === 'MULLIGAN'
        ) {
          navigate(`/duel/${roomId}/game`);
        }
      } catch {
        showToast(t.duel.notifications.roomNotFound, 'error');
        navigate('/duel');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoom();
  }, [roomId, navigate, showToast, t.duel.notifications.roomNotFound]);

  // Fetch user's decks
  const { data: userDecksResponse, isLoading: loadingDecks } = useQuery({
    queryKey: ['user-decks', language],
    queryFn: () => deckService.getAllDecks({ limit: 100, kind: 'DECK' }),
    enabled: isAuthenticated && myRole !== 'spectator',
  });

  // Fetch team decks
  const { data: teamDecksResponse, isLoading: loadingTeamDecks } = useQuery({
    queryKey: ['team-decks-for-duel', language, room?.format],
    queryFn: () => deckService.getTeamDecksForUser({ limit: 100, kind: 'DECK' }),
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
  // Filter team decks: exclude user's own decks (already shown in "My Decks")
  const eligibleTeamDecks = filterEligibleDecks(teamDecksResponse?.decks)?.filter(
    (deck) => deck.user?.id !== user?.id
  );

  // Join room as guest
  const joinMutation = useMutation({
    mutationFn: () => duelService.joinRoomByCode(room!.code),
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
    mutationFn: ({ deckId, sessionId }: { deckId: string; sessionId?: string | null }) =>
      duelService.selectDeck(currentRoomId!, deckId, sessionId),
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

  // Update room options (host only)
  const updateOptionsMutation = useMutation({
    mutationFn: (options: { format?: string; matchFormat?: string; allowSpectators?: boolean; spectatorCanSeeHands?: boolean; trainingMode?: boolean; revealedHands?: boolean }) =>
      duelService.updateRoomOptions(currentRoomId!, options),
    onSuccess: () => {
      setShowOptionsModal(false);
      // The room update will come through the WebSocket event
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Kick user (host only)
  const kickMutation = useMutation({
    mutationFn: (userId: string) => duelService.kickUser(currentRoomId!, userId),
    onError: (error: Error) => {
      showToast(error.message || t.duel.notifications.errorOccurred, 'error');
    },
  });

  // Open options modal
  const handleOpenOptionsModal = () => {
    if (!room) return;
    setEditingOptions({
      format: room.format as DeckFormat,
      matchFormat: room.matchFormat as MatchFormat,
      allowSpectators: room.allowSpectators,
      spectatorCanSeeHands: room.spectatorCanSeeHands,
      trainingMode: room.trainingMode ?? false,
      revealedHands: room.revealedHands ?? false,
    });
    setShowOptionsModal(true);
  };

  // Submit options update
  const handleUpdateOptions = () => {
    if (!editingOptions) return;
    updateOptionsMutation.mutate({
      format: editingOptions.format,
      matchFormat: editingOptions.matchFormat,
      allowSpectators: editingOptions.allowSpectators,
      spectatorCanSeeHands: editingOptions.spectatorCanSeeHands,
      trainingMode: editingOptions.trainingMode,
      revealedHands: editingOptions.revealedHands,
    });
  };

  // Handle deck selection
  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    // If trackingSessionId is already set, send it; otherwise it will be updated when SessionSelectorInline loads
    selectDeckMutation.mutate({ deckId, sessionId: trackingSessionId });
  };

  // Handle tracking session change - update tracking session directly via dedicated endpoint
  const handleTrackingSessionChange = async (sessionId: string | null) => {
    setTrackingSessionId(sessionId);
    // If deck is already selected and game state exists, update tracking session via dedicated endpoint
    if (currentRoomId && (selectedDeckId || hasDeckSelected) && !isReady) {
      try {
        await duelService.updateTrackingSession(currentRoomId, sessionId);
      } catch (error) {
        console.error('Error updating tracking session:', error);
      }
    }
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
      <SEO title={`Duel Room ${room.code}`} description="Duel room" path={`/duel/${roomId}`} />
      <Header />

      <main className="flex-1 container mx-auto py-6 max-w-4xl">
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
                {/* Tooltip with spectator names and kick buttons */}
                <div className="absolute right-0 top-full mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-2 px-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 min-w-max">
                  <p className="text-xs text-gray-400 mb-1">{t.duel.room.spectators || 'Spectators'}</p>
                  <ul className="space-y-1">
                    {spectators.map((spectator) => (
                      <li key={spectator.id} className="flex items-center justify-between gap-3">
                        <span className="text-sm text-white">
                          {getPlayerDisplayName(spectator, 'Unknown', t.duel.lobby.deletedUser)}
                        </span>
                        {isHost && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              kickMutation.mutate(spectator.id);
                            }}
                            disabled={kickMutation.isPending}
                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                            title={t.duel.room.kickUser}
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        )}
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

        {/* Room Info */}
        <div className="flex flex-col items-center gap-2 mb-6">
          {/* Format and Match Format */}
          <div className="flex items-center gap-2">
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

          {/* Options Icons Row */}
          <div className="flex items-center gap-1">
            {/* Spectators Icon (with hands visible indicator if enabled) */}
            <div className="relative group">
              <div
                className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                  room.allowSpectators
                    ? 'text-green-400 bg-green-500/10'
                    : 'text-gray-500 bg-gray-500/10'
                }`}
              >
                {room.allowSpectators ? <Users className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                {room.allowSpectators && room.spectatorCanSeeHands && (
                  <Eye className="w-3.5 h-3.5 text-blue-400" />
                )}
              </div>
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-white whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {room.allowSpectators
                  ? (room.spectatorCanSeeHands
                      ? `${t.duel.room.spectatorsAllowed} (${t.duel.room.handsVisible.toLowerCase()})`
                      : t.duel.room.spectatorsAllowed)
                  : t.duel.room.noSpectators}
              </div>
            </div>

            {/* Separator */}
            {(room.trainingMode || room.revealedHands) && (
              <div className="w-px h-4 bg-gray-700 mx-1" />
            )}

            {/* Training Mode Icon */}
            {room.trainingMode && (
              <div className="relative group">
                <div className="p-1.5 rounded-lg text-amber-400 bg-amber-500/10">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-white whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  {t.duel.room.trainingMode}
                </div>
              </div>
            )}

            {/* Revealed Hands Icon */}
            {room.revealedHands && (
              <div className="relative group">
                <div className="p-1.5 rounded-lg text-amber-400 bg-amber-500/10">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs text-white whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  {t.duel.room.revealedHands}
                </div>
              </div>
            )}

            {/* Edit Options Button (host only, WAITING or DECK_SELECTION) */}
            {isHost && (room.status === 'WAITING' || room.status === 'DECK_SELECTION') && (
              <button
                onClick={handleOpenOptionsModal}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors ml-1"
                title={t.duel.room.editOptions}
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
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
              isWaitingForOpponent={room.status === 'WAITING'}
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

              {/* Session selector for deck play tracking - only show when deck is selected and it's the first game */}
              {(selectedDeckId || hasDeckSelected) && room.currentGameNumber === 1 && (
                <SessionSelectorInline
                  deckId={selectedDeckId || (isHost ? room.hostDeckId! : room.guestDeckId!)}
                  selectedSessionId={trackingSessionId}
                  onSelectSession={handleTrackingSessionChange}
                  disabled={isReady}
                />
              )}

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
              <RoomCodeBadge code={room.code} roomId={room.id} showSharePrompt={isHost && !room.guest} />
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
            <RoomCodeBadge code={room.code} roomId={room.id} />
          </div>
        )}

        {/* Actions: Close/Leave/Kick Guest */}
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
          {/* Host can kick the guest (pre-game only) */}
          {isHost && room.guest && (room.status === 'WAITING' || room.status === 'DECK_SELECTION') && (
            <button
              onClick={() => kickMutation.mutate(room.guest!.id)}
              disabled={kickMutation.isPending}
              className="px-4 py-2 text-sm text-orange-400 hover:text-orange-300 transition-colors flex items-center gap-2"
            >
              {kickMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Ban className="w-4 h-4" />
              )}
              {t.duel.room.kickGuest}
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

      {/* Options Modal */}
      {showOptionsModal && editingOptions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700 max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">{t.duel.room.editOptions}</h3>
              <button
                onClick={() => setShowOptionsModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* ==================== MATCH SECTION ==================== */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-purple-400 border-b border-gray-700 pb-2">
                  <Swords className="w-5 h-5" />
                  <h3 className="font-semibold">Match</h3>
                </div>

                {/* Format selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.duel.lobby.format}
                  </label>
                  <div className="flex bg-gray-700 rounded-lg p-1">
                    {(['CORE', 'INFINITY'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setEditingOptions({ ...editingOptions, format: f as DeckFormat })}
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 ${
                          editingOptions.format === f
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'text-gray-300 hover:text-white'
                        }`}
                      >
                        {f === 'CORE' ? 'Core' : 'Infinity'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Match format selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.duel.lobby.matchFormat}
                  </label>
                  <div className="flex bg-gray-700 rounded-lg p-1">
                    {(['BO1', 'BO3', 'BO5'] as const).map((mf) => (
                      <button
                        key={mf}
                        onClick={() => setEditingOptions({ ...editingOptions, matchFormat: mf as MatchFormat })}
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 ${
                          editingOptions.matchFormat === mf
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'text-gray-300 hover:text-white'
                        }`}
                      >
                        {t.duel.lobby[mf.toLowerCase() as 'bo1' | 'bo3' | 'bo5']}
                      </button>
                    ))}
                  </div>
                  <p className="text-gray-500 text-xs mt-1">{t.duel.lobby.matchFormatDesc}</p>
                </div>
              </div>

              {/* ==================== SPECTATORS SECTION ==================== */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-blue-400 border-b border-gray-700 pb-2">
                  <Users className="w-5 h-5" />
                  <h3 className="font-semibold">{t.duel.room.spectators}</h3>
                </div>

                {/* Spectators toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{t.duel.lobby.allowSpectators}</p>
                    <p className="text-gray-500 text-sm">{t.duel.lobby.allowSpectatorsDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingOptions({ ...editingOptions, allowSpectators: !editingOptions.allowSpectators })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      editingOptions.allowSpectators ? 'bg-purple-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        editingOptions.allowSpectators ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Spectator hands visibility */}
                {editingOptions.allowSpectators && (
                  <div className="flex items-center justify-between pl-4 border-l-2 border-blue-500/50 ml-2">
                    <div>
                      <p className="text-white font-medium flex items-center gap-2">
                        {editingOptions.spectatorCanSeeHands ? (
                          <Eye className="w-4 h-4 text-green-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        )}
                        {t.duel.lobby.showHandsToSpectators}
                      </p>
                      <p className="text-gray-500 text-sm">{t.duel.lobby.showHandsToSpectatorsDesc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingOptions({ ...editingOptions, spectatorCanSeeHands: !editingOptions.spectatorCanSeeHands })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        editingOptions.spectatorCanSeeHands ? 'bg-purple-600' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          editingOptions.spectatorCanSeeHands ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* ==================== TRAINING SECTION ==================== */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-amber-400 border-b border-gray-700 pb-2">
                  <GraduationCap className="w-5 h-5" />
                  <h3 className="font-semibold">{t.duel.room.trainingSection}</h3>
                </div>

                {/* Training Mode - Probabilities */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-amber-400" />
                      {t.duel.probabilities?.title || 'Draw Probabilities'}
                    </p>
                    <p className="text-gray-500 text-sm">{t.duel.room.trainingModeDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingOptions({ ...editingOptions, trainingMode: !editingOptions.trainingMode })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      editingOptions.trainingMode ? 'bg-amber-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        editingOptions.trainingMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Revealed Hands */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium flex items-center gap-2">
                      <Eye className="w-4 h-4 text-amber-400" />
                      {t.duel.room.revealedHands}
                    </p>
                    <p className="text-gray-500 text-sm">{t.duel.room.revealedHandsDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingOptions({ ...editingOptions, revealedHands: !editingOptions.revealedHands })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      editingOptions.revealedHands ? 'bg-amber-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        editingOptions.revealedHands ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowOptionsModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={handleUpdateOptions}
                disabled={updateOptionsMutation.isPending}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {updateOptionsMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {t.duel.room.save}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

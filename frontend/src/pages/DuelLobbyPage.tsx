import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import * as duelService from '../services/duelService';
import type { DuelRoom, CreateRoomDto, MatchFormat } from '../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../types/duel.types';
import { DeckFormat } from '../types/deck.types';
import {
  Swords,
  Plus,
  Users,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  History,
  RefreshCw,
  Star,
  ChevronDown,
  ChevronUp,
  Trophy,
  Equal,
  Flag,
  Lightbulb,
  GraduationCap,
  BarChart3,
  X,
} from 'lucide-react';
import { ColorIcons } from '../components/cards/ColorIcon';
import { formatRelativeDateTime } from '../utils/dateUtils';

export function DuelLobbyPage() {
  const { t, language } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Join room state
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  // Create room state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateRoomDto>({
    format: DeckFormat.CORE,
    matchFormat: 'BO1' as MatchFormat,
    allowSpectators: true,
    spectatorCanSeeHands: false,
    trainingMode: false,
    revealedHands: false,
  });

  // Expanded room history state (for BO3/BO5 game details)
  const [expandedRooms, setExpandedRooms] = useState<Set<string>>(new Set());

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

  const toggleRoomExpanded = (roomId: string) => {
    setExpandedRooms((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(roomId)) {
        newSet.delete(roomId);
      } else {
        newSet.add(roomId);
      }
      return newSet;
    });
  };

  // Fetch active rooms
  const {
    data: activeRooms,
    isLoading: loadingActiveRooms,
    refetch: refetchActiveRooms,
  } = useQuery({
    queryKey: ['duel-active-rooms'],
    queryFn: duelService.getMyActiveRooms,
    enabled: isAuthenticated,
    refetchOnMount: 'always',
  });

  // Fetch room history
  const { data: roomHistory, isLoading: loadingHistory } = useQuery({
    queryKey: ['duel-room-history'],
    queryFn: () => duelService.getMyRoomHistory(10),
    enabled: isAuthenticated,
  });

  // Create room mutation
  const createRoomMutation = useMutation({
    mutationFn: duelService.createRoom,
    onSuccess: (room) => {
      showToast(t.duel.lobby.roomCreated, 'success');
      navigate(`/duel/${room.id}`);
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.lobby.failedToCreate, 'error');
    },
  });

  // Close room mutation
  const closeRoomMutation = useMutation({
    mutationFn: duelService.closeRoom,
    onSuccess: () => {
      showToast(t.duel.lobby.roomClosed || 'Room closed', 'success');
      refetchActiveRooms();
    },
    onError: (error: Error) => {
      showToast(error.message || t.duel.lobby.failedToClose || 'Failed to close room', 'error');
    },
  });

  // Join room by code
  const handleJoinRoom = async () => {
    if (!joinCode.trim()) return;

    setIsJoining(true);
    try {
      // First try to get room by code
      const room = await duelService.getRoomByCode(joinCode.trim().toUpperCase());
      navigate(`/duel/${room.id}`);
    } catch {
      showToast(t.duel.lobby.roomNotFound, 'error');
    } finally {
      setIsJoining(false);
    }
  };

  // Handle create room
  const handleCreateRoom = () => {
    createRoomMutation.mutate(createForm);
    setShowCreateModal(false);
  };

  // Navigate to existing room
  const handleGoToRoom = (room: DuelRoom) => {
    navigate(`/duel/${room.id}`);
  };

  // Format status display
  const getStatusBadge = (status: DuelRoom['status']) => {
    const statusConfig: Record<DuelRoom['status'], { color: string; label: string }> = {
      WAITING: { color: 'bg-yellow-500', label: t.duel.lobby.statusWaiting },
      DECK_SELECTION: { color: 'bg-blue-500', label: t.duel.lobby.statusDeckSelection },
      TOSS: { color: 'bg-purple-500', label: t.duel.lobby.statusToss },
      STARTING_HANDS: { color: 'bg-purple-500', label: t.duel.lobby.statusStartingHands },
      MULLIGAN: { color: 'bg-purple-500', label: t.duel.lobby.statusMulligan },
      IN_PROGRESS: { color: 'bg-green-500', label: t.duel.lobby.statusInProgress },
      BETWEEN_GAMES: { color: 'bg-orange-500', label: t.duel.lobby.statusBetweenGames },
      COMPLETED: { color: 'bg-gray-500', label: t.duel.lobby.statusCompleted },
      ABANDONED: { color: 'bg-red-500', label: t.duel.lobby.statusAbandoned },
    };

    const config = statusConfig[status];
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium text-white ${config.color}`}>
        {config.label}
      </span>
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <SEO title="Duel" description="Play online 1v1 duels" path="/duel" />
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Swords className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">{t.duel.lobby.loginRequired}</h2>
            <p className="text-gray-400 mb-4">{t.duel.lobby.loginRequiredDesc}</p>
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              {t.duel.lobby.login}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO title="Duel" description="Play online 1v1 duels" path="/duel" />
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Hero section */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Swords className="w-10 h-10 text-purple-500" />
            <h1 className="text-4xl font-bold text-white">{t.duel.lobby.title}</h1>
          </div>
          <p className="text-gray-400 max-w-2xl mx-auto">
            {t.duel.lobby.description}
          </p>

          {/* Tips carousel */}
          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            <Lightbulb className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <span className="text-yellow-500 font-medium">{t.duel.lobby.tips.title} :</span>
            <span className="text-gray-300 transition-opacity duration-300">
              {t.duel.lobby.tips[tipKeys[currentTipIndex]]}
            </span>
          </div>
        </div>

        {/* Action cards */}
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
          {/* Create room card */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <Plus className="w-6 h-6 text-purple-500" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{t.duel.lobby.createRoom}</h2>
                <p className="text-gray-400 text-sm">{t.duel.lobby.createRoomDesc}</p>
              </div>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={createRoomMutation.isPending}
              className="w-full py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {createRoomMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  {t.duel.lobby.createNewRoom}
                </>
              )}
            </button>
          </div>

          {/* Join room card */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-blue-500/20 rounded-lg">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{t.duel.lobby.joinRoom}</h2>
                <p className="text-gray-400 text-sm">{t.duel.lobby.joinRoomDesc}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={t.duel.lobby.enterCode}
                maxLength={6}
                className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase tracking-wider text-center font-mono"
                onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
              <button
                onClick={handleJoinRoom}
                disabled={!joinCode.trim() || isJoining}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isJoining ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <ArrowRight className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Active rooms section */}
        {activeRooms && activeRooms.length > 0 && (
          <div className="max-w-4xl mx-auto mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-green-500" />
                {t.duel.lobby.activeRooms}
              </h2>
              <button
                onClick={() => refetchActiveRooms()}
                className="p-2 text-gray-400 hover:text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {activeRooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-purple-500 transition-colors cursor-pointer"
                  onClick={() => handleGoToRoom(room)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-lg text-purple-400">{room.code}</span>
                      {getStatusBadge(room.status)}
                      <span className="text-gray-400 text-sm">
                        {room.host.id === user?.id
                          ? room.guest
                            ? `${t.duel.lobby.vs} ${getPlayerDisplayName(room.guest, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}`
                            : t.duel.lobby.waitingForOpponent
                          : `${t.duel.lobby.vs} ${getPlayerDisplayName(room.host, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                      {room.allowSpectators && (
                        <span className="flex items-center gap-1 text-sm">
                          <Eye className="w-4 h-4" />
                          {room.spectatorCount}
                        </span>
                      )}
                      {room.host.id === user?.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            closeRoomMutation.mutate(room.id);
                          }}
                          disabled={closeRoomMutation.isPending}
                          className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                          title={t.duel.lobby.closeRoom || 'Close room'}
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Room history section */}
        {roomHistory && roomHistory.length > 0 && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-gray-400" />
              {t.duel.lobby.recentGames}
            </h2>
            <div className="space-y-3">
              {roomHistory.map((room) => {
                const isUserHost = room.host.id === user?.id;
                const myPlayer = isUserHost ? room.host : room.guest;
                const myDeck = isUserHost ? room.hostDeck : room.guestDeck;
                const opponent = isUserHost ? room.guest : room.host;
                const opponentDeck = isUserHost ? room.guestDeck : room.hostDeck;
                // firstPlayer: 1 = host started, 2 = guest started
                const myPlayerNumber = isUserHost ? 1 : 2;
                const iWentFirst = room.firstPlayer === myPlayerNumber;
                // Match score (for BO3/BO5)
                const myWins = isUserHost ? room.player1Wins : room.player2Wins;
                const opponentWins = isUserHost ? room.player2Wins : room.player1Wins;
                const isBO3orBO5 = room.matchFormat && room.matchFormat !== 'BO1';

                return (
                  <div
                    key={room.id}
                    className="bg-gray-800/50 rounded-lg p-4 border border-gray-700"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-gray-500">{room.code}</span>
                        {getStatusBadge(room.status)}
                        {/* Match format badge */}
                        {room.matchFormat && room.matchFormat !== 'BO1' && (
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">
                            {t.duel.lobby[room.matchFormat.toLowerCase() as 'bo1' | 'bo3' | 'bo5'] || room.matchFormat}
                          </span>
                        )}
                      </div>
                      <div className="text-gray-500 text-sm">
                        {formatRelativeDateTime(room.completedAt || room.createdAt, t, language)}
                      </div>
                    </div>

                    {/* Match score with stars for BO3/BO5 */}
                    {isBO3orBO5 && (
                      <div className="mt-3 flex items-center justify-center gap-6">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm ${myWins > opponentWins ? 'text-green-400 font-medium' : 'text-gray-400'}`}>
                            {getPlayerDisplayName(myPlayer, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                          </span>
                          <div className="flex gap-0.5">
                            {Array(myWins).fill(0).map((_, i) => (
                              <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            ))}
                          </div>
                        </div>
                        <span className="text-gray-600 text-lg font-bold">{myWins} - {opponentWins}</span>
                        <div className="flex items-center gap-2">
                          <div className="flex gap-0.5">
                            {Array(opponentWins).fill(0).map((_, i) => (
                              <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            ))}
                          </div>
                          <span className={`text-sm ${opponentWins > myWins ? 'text-green-400 font-medium' : 'text-gray-400'}`}>
                            {getPlayerDisplayName(opponent, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                          </span>
                        </div>
                        {(room.draws ?? 0) > 0 && (
                          <span className="text-xs text-gray-500">
                            ({room.draws} {t.duel.draw?.result || 'Draw'})
                          </span>
                        )}
                      </div>
                    )}

                    {/* Players with decks for BO1 or additional info */}
                    {!isBO3orBO5 && (
                      <div className="mt-3 flex items-center gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`${room.winner?.id === myPlayer?.id ? 'text-green-400 font-medium' : 'text-gray-400'} ${isDeletedUser(myPlayer) ? 'italic' : ''}`}>
                            {getPlayerDisplayName(myPlayer, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                          </span>
                          {room.firstPlayer && (
                            <span className={`text-xs px-1.5 py-0.5 rounded ${iWentFirst ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-700 text-gray-500'}`}>
                              {iWentFirst ? t.duel.lobby.wentFirst : t.duel.lobby.wentSecond}
                            </span>
                          )}
                          {myDeck && (
                            <span className="flex items-center gap-1 text-gray-500">
                              <ColorIcons colors={myDeck.colors} size="sm" />
                              <span className="text-xs">{myDeck.name}</span>
                            </span>
                          )}
                        </div>
                        <span className="text-gray-600">{t.duel.lobby.vs}</span>
                        <div className="flex items-center gap-2">
                          <span className={`${room.winner?.id === opponent?.id ? 'text-green-400 font-medium' : 'text-gray-400'} ${isDeletedUser(opponent) ? 'italic' : ''}`}>
                            {getPlayerDisplayName(opponent, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                          </span>
                          {room.firstPlayer && (
                            <span className={`text-xs px-1.5 py-0.5 rounded ${!iWentFirst ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-700 text-gray-500'}`}>
                              {!iWentFirst ? t.duel.lobby.wentFirst : t.duel.lobby.wentSecond}
                            </span>
                          )}
                          {opponentDeck && (
                            <span className="flex items-center gap-1 text-gray-500">
                              <ColorIcons colors={opponentDeck.colors} size="sm" />
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Decks info for BO3/BO5 */}
                    {isBO3orBO5 && (myDeck || opponentDeck) && (
                      <div className="mt-2 flex items-center justify-center gap-4 text-xs text-gray-500">
                        {myDeck && (
                          <span className="flex items-center gap-1">
                            <ColorIcons colors={myDeck.colors} size="sm" />
                            <span>{myDeck.name}</span>
                          </span>
                        )}
                        {myDeck && opponentDeck && <span className="text-gray-600">vs</span>}
                        {opponentDeck && (
                          <span className="flex items-center gap-1">
                            <ColorIcons colors={opponentDeck.colors} size="sm" />
                          </span>
                        )}
                      </div>
                    )}

                    {/* Expand button for BO3/BO5 with game results */}
                    {isBO3orBO5 && room.gameResults && room.gameResults.length > 0 && (
                      <>
                        <button
                          onClick={() => toggleRoomExpanded(room.id)}
                          className="mt-3 w-full flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-gray-300 transition-colors py-1"
                        >
                          {expandedRooms.has(room.id) ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              {t.duel.lobby.hideDetails || 'Hide details'}
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              {t.duel.lobby.showDetails || 'Show details'}
                            </>
                          )}
                        </button>

                        {/* Game details when expanded */}
                        {expandedRooms.has(room.id) && (
                          <div className="mt-3 space-y-2 border-t border-gray-700 pt-3">
                            {room.gameResults.map((game) => {
                              const gameWinner = game.winnerId === room.host.id ? room.host : game.winnerId === room.guest?.id ? room.guest : null;
                              const isDraw = game.reason === 'draw';
                              const isSurrender = game.reason === 'surrender';
                              const firstPlayerName = game.firstPlayer === 1 ? room.host : room.guest;
                              const iWonThis = game.winnerId === (isUserHost ? room.host.id : room.guest?.id);

                              return (
                                <div
                                  key={game.gameNumber}
                                  className={`flex items-center justify-between p-2 rounded ${
                                    isDraw ? 'bg-yellow-500/10' : iWonThis ? 'bg-green-500/10' : 'bg-red-500/10'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-gray-500 text-sm font-medium">
                                      {t.duel.lobby.game || 'Game'} {game.gameNumber}
                                    </span>
                                    {/* Who started */}
                                    <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                                      {getPlayerDisplayName(firstPlayerName, t.duel.lobby.unknown, t.duel.lobby.deletedUser)} {t.duel.lobby.started || 'started'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {/* Result icon */}
                                    {isDraw ? (
                                      <Equal className="w-4 h-4 text-yellow-400" />
                                    ) : isSurrender ? (
                                      <Flag className="w-4 h-4 text-orange-400" />
                                    ) : (
                                      <Trophy className="w-4 h-4 text-green-400" />
                                    )}
                                    {/* Winner/Result */}
                                    <span className={`text-sm ${isDraw ? 'text-yellow-400' : iWonThis ? 'text-green-400' : 'text-red-400'}`}>
                                      {isDraw
                                        ? t.duel.draw?.result || 'Draw'
                                        : gameWinner
                                          ? getPlayerDisplayName(gameWinner, t.duel.lobby.unknown, t.duel.lobby.deletedUser)
                                          : '-'
                                      }
                                      {isSurrender && ` (${t.duel.lobby.surrender || 'surrender'})`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Loading states */}
        {(loadingActiveRooms || loadingHistory) && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
          </div>
        )}
      </main>

      <Footer />

      {/* Create room modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-6">{t.duel.lobby.createRoom}</h2>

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
                    {([DeckFormat.CORE, DeckFormat.INFINITY] as const).map((format) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => setCreateForm({ ...createForm, format })}
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 ${
                          createForm.format === format
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'text-gray-300 hover:text-white'
                        }`}
                      >
                        {format === DeckFormat.CORE ? 'Core' : 'Infinity'}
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
                    {(['BO1', 'BO3', 'BO5'] as const).map((format) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => setCreateForm({ ...createForm, matchFormat: format })}
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 ${
                          createForm.matchFormat === format
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'text-gray-300 hover:text-white'
                        }`}
                      >
                        {t.duel.lobby[format.toLowerCase() as 'bo1' | 'bo3' | 'bo5']}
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
                    onClick={() =>
                      setCreateForm({
                        ...createForm,
                        allowSpectators: !createForm.allowSpectators,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      createForm.allowSpectators ? 'bg-purple-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        createForm.allowSpectators ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Spectator hands visibility */}
                {createForm.allowSpectators && (
                  <div className="flex items-center justify-between pl-4 border-l-2 border-blue-500/50 ml-2">
                    <div>
                      <p className="text-white font-medium flex items-center gap-2">
                        {createForm.spectatorCanSeeHands ? (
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
                      onClick={() =>
                        setCreateForm({
                          ...createForm,
                          spectatorCanSeeHands: !createForm.spectatorCanSeeHands,
                        })
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        createForm.spectatorCanSeeHands ? 'bg-purple-600' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          createForm.spectatorCanSeeHands ? 'translate-x-6' : 'translate-x-1'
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
                    onClick={() =>
                      setCreateForm({
                        ...createForm,
                        trainingMode: !createForm.trainingMode,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      createForm.trainingMode ? 'bg-amber-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        createForm.trainingMode ? 'translate-x-6' : 'translate-x-1'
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
                    onClick={() =>
                      setCreateForm({
                        ...createForm,
                        revealedHands: !createForm.revealedHands,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      createForm.revealedHands ? 'bg-amber-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        createForm.revealedHands ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={handleCreateRoom}
                disabled={createRoomMutation.isPending}
                className="flex-1 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {createRoomMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  t.duel.lobby.create
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

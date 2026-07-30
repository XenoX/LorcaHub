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
  Trophy,
  Equal,
  Flag,
  Lightbulb,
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
  const [createForm, setCreateForm] = useState<CreateRoomDto>({
    format: DeckFormat.CORE,
    matchFormat: 'BO1' as MatchFormat,
    allowSpectators: true,
    spectatorCanSeeHands: false,
    trainingMode: false,
    revealedHands: false,
  });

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
    queryFn: () => duelService.getMyRoomHistory(6),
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
        <SEO title={t.seo.duel.title} description={t.seo.duel.description} keywords={t.seo.duel.keywords} path="/duel" />
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Swords className="w-16 h-16 text-purple-400 mx-auto mb-4 drop-shadow-[0_0_12px_rgba(168,85,247,0.5)]" />
            <h2 className="text-2xl font-bold text-white mb-2">{t.duel.lobby.loginRequired}</h2>
            <p className="text-gray-400 mb-4">{t.duel.lobby.loginRequiredDesc}</p>
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg transition-all duration-300"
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
      <SEO title={t.seo.duel.title} description={t.seo.duel.description} keywords={t.seo.duel.keywords} path="/duel" />
      <Header />

      <main className="flex-1 container mx-auto py-8">
        {/* Hero section */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Swords className="w-10 h-10 text-purple-400 drop-shadow-[0_0_12px_rgba(168,85,247,0.5)]" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">{t.duel.lobby.title}</h1>
          </div>
          <p className="text-gray-400">
            {t.duel.lobby.description}
          </p>

          {/* Training mode info */}
          <div className="mt-6 mx-auto max-w-2xl bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 text-left">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm">
                <p className="text-blue-300">{t.duel.lobby.trainingInfo}</p>
                <p className="text-blue-300 mt-2">
                  {t.duel.lobby.duelsInkPromo}{' '}
                  <a href="https://duels.ink" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline font-medium">
                    duels.ink
                  </a>
                </p>
              </div>
            </div>
          </div>

          {/* Tips carousel */}
          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            <Lightbulb className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <span className="text-yellow-500 font-medium whitespace-nowrap">{t.duel.lobby.tips.title} :</span>
            <span className="text-gray-300 transition-opacity duration-300">
              {t.duel.lobby.tips[tipKeys[currentTipIndex]]}
            </span>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Join & Create column */}
          <div className="lg:col-span-2 lg:order-2 space-y-6">
            {/* Join room section */}
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-blue-500" />
                {t.duel.lobby.joinRoom}
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={t.duel.lobby.enterCode}
                  maxLength={6}
                  className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:shadow-[0_0_12px_rgba(59,130,246,0.2)] uppercase tracking-wider text-center font-mono transition-all duration-300"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={!joinCode.trim() || isJoining}
                  className="px-6 py-3 border border-blue-500 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isJoining ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ArrowRight className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <hr className="border-gray-700" />

            {/* Create room form (inline) */}
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                <Plus className="w-5 h-5 text-purple-500" />
                {t.duel.lobby.createRoom}
              </h2>

              <div className="space-y-4">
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
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 hover:scale-105 ${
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
                        className={`flex-1 px-4 py-2 rounded-md font-medium transition-all duration-200 hover:scale-105 ${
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

              {/* Create button */}
              <button
                onClick={handleCreateRoom}
                disabled={createRoomMutation.isPending}
                className="w-full mt-6 py-3 border border-purple-500 text-purple-400 hover:bg-purple-500/10 rounded-lg transition-all duration-300 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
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
          </div>

          {/* Active rooms & History column */}
          <div className="lg:col-span-3 lg:order-1 space-y-6">
            {/* Active rooms section */}
            {activeRooms && activeRooms.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-500 animate-pulse" />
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
                      className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/10 transition-all duration-300 cursor-pointer"
                      onClick={() => handleGoToRoom(room)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="font-mono text-lg text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">{room.code}</span>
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
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Room history section */}
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                <History className="w-5 h-5 text-gray-400" />
                {t.duel.lobby.recentGames}
              </h2>
              {roomHistory && roomHistory.length > 0 ? (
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

                    const isWinner = room.status === 'COMPLETED' && room.winner?.id === (isUserHost ? room.host.id : room.guest?.id);
                    const isLoser = room.status === 'COMPLETED' && room.winner && room.winner.id !== (isUserHost ? room.host.id : room.guest?.id);
                    const isDraw = room.status === 'COMPLETED' && !room.winner;

                    return (
                      <div
                        key={room.id}
                        className={`bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:bg-gray-800 transition-colors duration-200 ${
                          isWinner ? 'border-l-2 border-l-green-500' : isLoser ? 'border-l-2 border-l-red-500' : isDraw ? 'border-l-2 border-l-yellow-500' : 'border-l-2 border-l-gray-600'
                        }`}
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
                            {room.trainingMode && (
                              <span title={t.duel.probabilities?.title || 'Draw Probabilities'}>
                                <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
                              </span>
                            )}
                            {room.revealedHands && (
                              <span title={t.duel.room.revealedHands}>
                                <Eye className="w-3.5 h-3.5 text-amber-400" />
                              </span>
                            )}
                          </div>
                          <div className="text-gray-500 text-sm">
                            {formatRelativeDateTime(room.completedAt || room.createdAt, t, language)}
                          </div>
                        </div>

                        {/* Match score for BO3/BO5 */}
                        {isBO3orBO5 && (
                          <div className="mt-2 flex items-center gap-2 text-sm">
                            <span className={`${myWins > opponentWins ? 'text-green-400 font-medium' : 'text-gray-400'}`}>
                              {getPlayerDisplayName(myPlayer, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                            </span>
                            {myDeck && (
                              <span className="flex items-center gap-1 text-gray-500">
                                <ColorIcons colors={myDeck.colors} size="sm" />
                              </span>
                            )}
                            <span className="text-gray-600 font-bold">{myWins} - {opponentWins}</span>
                            {opponentDeck && (
                              <span className="flex items-center gap-1 text-gray-500">
                                <ColorIcons colors={opponentDeck.colors} size="sm" />
                              </span>
                            )}
                            <span className={`${opponentWins > myWins ? 'text-green-400 font-medium' : 'text-gray-400'}`}>
                              {getPlayerDisplayName(opponent, t.duel.lobby.unknown, t.duel.lobby.deletedUser)}
                            </span>
                            {(room.draws ?? 0) > 0 && (
                              <span className="text-xs text-gray-500">
                                ({room.draws} {t.duel.draw?.result || 'Draw'})
                              </span>
                            )}
                          </div>
                        )}

                        {/* Players with decks for BO1 */}
                        {!isBO3orBO5 && (
                          <div className="mt-2 flex items-center gap-2 text-sm">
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
                            <span className="text-gray-600">{t.duel.lobby.vs}</span>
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
                        )}

                        {/* Game details for BO3/BO5 - always visible */}
                        {isBO3orBO5 && room.gameResults && room.gameResults.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {room.gameResults.map((game) => {
                              const gameWinner = game.winnerId === room.host.id ? room.host : game.winnerId === room.guest?.id ? room.guest : null;
                              const isDraw = game.reason === 'draw';
                              const isSurrender = game.reason === 'surrender';
                              const firstPlayerName = game.firstPlayer === 1 ? room.host : room.guest;
                              const iWonThis = game.winnerId === (isUserHost ? room.host.id : room.guest?.id);

                              return (
                                <div
                                  key={game.gameNumber}
                                  className={`flex items-center justify-between px-2 py-1 rounded text-xs ${
                                    isDraw ? 'bg-yellow-500/10' : iWonThis ? 'bg-green-500/10' : 'bg-red-500/10'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-gray-500 font-medium">
                                      {t.duel.lobby.game || 'Game'} {game.gameNumber}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                                      {getPlayerDisplayName(firstPlayerName, t.duel.lobby.unknown, t.duel.lobby.deletedUser)} {t.duel.lobby.started || 'started'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {isDraw ? (
                                      <Equal className="w-3.5 h-3.5 text-yellow-400" />
                                    ) : isSurrender ? (
                                      <Flag className="w-3.5 h-3.5 text-orange-400" />
                                    ) : (
                                      <Trophy className="w-3.5 h-3.5 text-green-400" />
                                    )}
                                    <span className={`${isDraw ? 'text-yellow-400' : iWonThis ? 'text-green-400' : 'text-red-400'}`}>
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
                      </div>
                    );
                  })}
                </div>
              ) : !loadingHistory && (
                <p className="text-gray-500 text-sm">{t.duel.lobby.noRecentGames}</p>
              )}
            </div>

            {/* Loading states */}
            {(loadingActiveRooms || loadingHistory) && (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

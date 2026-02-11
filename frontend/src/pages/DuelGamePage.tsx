import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDuelSocket } from '../hooks/useDuelSocket';
import { useDuelGame } from '../hooks/useDuelGame';
import { useDuelChat } from '../hooks/useDuelChat';
import { useDuelKeyboardShortcuts } from '../hooks/useDuelKeyboardShortcuts';
import { prefetchCardNames } from '../hooks/useCardName';
import { getLocalizedImageUrl } from '../utils/cardImageUtils';
import { extractEdgeColor } from '../utils/imageColorUtils';
import { DuelSidebar } from '../components/duel/DuelSidebar';
import { DuelPlayerArea } from '../components/duel/DuelPlayerArea';
import { DuelOpponentArea } from '../components/duel/DuelOpponentArea';
import { DuelHand } from '../components/duel/DuelHand';
import { DuelChat } from '../components/duel/DuelChat';
import { DuelHistory } from '../components/duel/DuelHistory';
import { DuelProbabilities } from '../components/duel/DuelProbabilities';
import { DuelMulliganModal } from '../components/duel/DuelMulliganModal';
import { DuelSpectatorMulliganModal } from '../components/duel/DuelSpectatorMulliganModal';
import { DuelScryPanel } from '../components/duel/DuelScryPanel';
import { DuelSearchDeckPanel } from '../components/duel/DuelSearchDeckPanel';
import { DuelVictoryModal } from '../components/duel/DuelVictoryModal';
import { DuelDrawModal } from '../components/duel/DuelDrawModal';
import { DuelMarkerModal } from '../components/duel/DuelMarkerModal';
import { StackedCardsModal } from '../components/duel/StackedCardsModal';
import { DuelOptionsModal, DuelOptions, DEFAULT_DUEL_OPTIONS } from '../components/duel/DuelKeyboardShortcutsModal';
import { setForceTouchMode } from '../hooks/useInputMethod';
import { PlaymatSelectionModal } from '../components/duel/PlaymatSelectionModal';
import { usePlaymatPreference } from '../hooks/usePlaymatPreference';
import { DuelCardReference } from '../components/duel/DuelCardReference';
import { DuelActionButton } from '../components/duel/DuelActionButton';
import { DuelNotificationBar, type DuelNotification } from '../components/duel/DuelNotificationBar';
import { FloatingActionCard } from '../components/duel/FloatingActionCard';
import { PersistentActionCard } from '../components/duel/PersistentActionCard';
import { DuelHandDraggedCard } from '../components/duel/DuelHandDragOverlay';
import { Confetti } from '../components/ui/Confetti';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useIsTouchDevice } from '../hooks/useInputMethod';
import type { CardInGame, SpectatorGameState, DuelActionType, ScryState, ActiveActionCard } from '../types/duel.types';
import { getPlayerDisplayName } from '../types/duel.types';
import type { DuelShortcutAction } from '../config/duelKeyboardShortcuts';
import {
  Loader2,
  MessageSquare,
  History,
  X,
  Hand,
  Trash,
  Play,
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
  ZoomIn,
  Eye,
  RefreshCw,
  ChevronDown,
  BarChart3,
  Search,
} from 'lucide-react';
import * as duelService from '../services/duelService';

// Helper to build full team logo URL
function getTeamLogoFullUrl(logoUrl: string | null | undefined): string | undefined {
  if (!logoUrl) return undefined;
  if (logoUrl.startsWith('http')) return logoUrl;
  return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${logoUrl}`;
}

export function DuelGamePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Playmat preference
  const { selection: playmatSelection, setSelection: setPlaymatSelection, currentPlaymatUrl, refreshRandomPlaymat } = usePlaymatPreference();

  // UI state
  const [showChat, setShowChat] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showProbabilities, setShowProbabilities] = useState(false);
  const [sidePanelWidth, setSidePanelWidth] = useState(360); // Default 360px
  const isResizingRef = useRef(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [victoryClaimBy, setVictoryClaimBy] = useState<1 | 2 | null>(null);
  const [showDrawModal, setShowDrawModal] = useState(false);
  const [drawClaimBy, setDrawClaimBy] = useState<1 | 2 | null>(null);
  const [showMarkerModal, setShowMarkerModal] = useState(false);
  const [selectedCardsForMarker, setSelectedCardsForMarker] = useState<CardInGame[]>([]);
  const [editDamageMode, setEditDamageMode] = useState(false);
  const [initialDamageValue, setInitialDamageValue] = useState<number | undefined>(undefined);
  const [gameEnded, setGameEnded] = useState(false);
  const [winner, setWinner] = useState<{ id: string; reason: string } | null>(null);
  const [matchInfo, setMatchInfo] = useState<{ matchComplete: boolean; matchScore: { player1Wins: number; player2Wins: number; draws: number } } | null>(null);
  // Game notes for deck play tracking
  const [gameNotes, setGameNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [chosenHandCardIndices, setChosenHandCardIndices] = useState<number[]>([]);
  const [chosenHandCardInstanceIds, setChosenHandCardInstanceIds] = useState<string[]>([]); // Track by instanceId for verification
  const [chosenBoardCardIds, setChosenBoardCardIds] = useState<string[]>([]);
  const [targetedBoardCardIds, setTargetedBoardCardIds] = useState<string[]>([]);
  // Track when I target my own cards (for different color effect)
  const [selfTargetedBoardCardIds, setSelfTargetedBoardCardIds] = useState<string[]>([]);
  // Track when opponent targets their own cards (for cyan pulse on opponent's board)
  const [opponentSelfTargetedBoardCardIds, setOpponentSelfTargetedBoardCardIds] = useState<string[]>([]);
  // For spectators: track targeted cards on player 2's board
  const [player2TargetedBoardCardIds, setPlayer2TargetedBoardCardIds] = useState<string[]>([]);
  // For spectators: track self-targeted cards (different color)
  const [player1SelfTargetedBoardCardIds, setPlayer1SelfTargetedBoardCardIds] = useState<string[]>([]);
  const [player2SelfTargetedBoardCardIds, setPlayer2SelfTargetedBoardCardIds] = useState<string[]>([]);
  // For spectators: track chosen hand cards for player 1 and player 2
  const [player1ChosenHandCardIndices, setPlayer1ChosenHandCardIndices] = useState<number[]>([]);
  const [player2ChosenHandCardIndices, setPlayer2ChosenHandCardIndices] = useState<number[]>([]);
  const [opponentRevealedHandCards, setOpponentRevealedHandCards] = useState<{ instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string; handIndex?: number }[]>([]);
  // For spectators: track revealed cards separately for player 2
  const [player2RevealedHandCards, setPlayer2RevealedHandCards] = useState<{ instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string; handIndex?: number }[]>([]);
  const [revealedInkCards, setRevealedInkCards] = useState<{ instanceId: string; cardId: string; name: string; imageUrl?: string; imageUrls?: Record<string, string>; isTapped: boolean }[]>([]);
  const [revealedInkCardsPlayerNumber, setRevealedInkCardsPlayerNumber] = useState<1 | 2 | null>(null);
  const [selectedRevealedInkCard, setSelectedRevealedInkCard] = useState<string | null>(null);
  const [showRevealedInkDeckSubmenu, setShowRevealedInkDeckSubmenu] = useState(false);
  const [zoomedInkCard, setZoomedInkCard] = useState<string | null>(null);
  const inkLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [myMulliganReady, setMyMulliganReady] = useState(false);
  const [opponentMulliganReady, setOpponentMulliganReady] = useState(false);
  const [showMulliganCountdown, setShowMulliganCountdown] = useState(false);
  const [originalMulliganCardIds, setOriginalMulliganCardIds] = useState<Set<string> | null>(null);
  const myMulliganReadyRef = useRef(myMulliganReady);
  myMulliganReadyRef.current = myMulliganReady;
  // For spectators: track mulligan ready states for both players
  const [player1MulliganReady, setPlayer1MulliganReady] = useState(false);
  const [player2MulliganReady, setPlayer2MulliganReady] = useState(false);
  // For spectators: track original mulligan cards to highlight new ones
  const [player1OriginalMulliganCardIds, setPlayer1OriginalMulliganCardIds] = useState<Set<string> | null>(null);
  const [player2OriginalMulliganCardIds, setPlayer2OriginalMulliganCardIds] = useState<Set<string> | null>(null);
  // For spectators with hidden hands: track original hand counts
  const [player1OriginalHandCount, setPlayer1OriginalHandCount] = useState<number | null>(null);
  const [player2OriginalHandCount, setPlayer2OriginalHandCount] = useState<number | null>(null);
  // For spectators: track how many cards each player mulliganed
  const [player1MulliganCount, setPlayer1MulliganCount] = useState<number | undefined>(undefined);
  const [player2MulliganCount, setPlayer2MulliganCount] = useState<number | undefined>(undefined);
  const [newlyDrawnCardId, setNewlyDrawnCardId] = useState<string | null>(null);
  const [opponentJustDrew, setOpponentJustDrew] = useState(false);
  // For spectators: track player 2's draw animation separately
  const [player2JustDrew, setPlayer2JustDrew] = useState(false);
  const [myInkedThisTurn, setMyInkedThisTurn] = useState(0);
  const [opponentInkedThisTurn, setOpponentInkedThisTurn] = useState(0);
  const [playerConnectionStatus, setPlayerConnectionStatus] = useState<{ player1Connected: boolean; player2Connected: boolean }>({ player1Connected: true, player2Connected: true });
  const [stackedCardsModalCard, setStackedCardsModalCard] = useState<CardInGame | null>(null);
  const [stackedCardsModalIsOpponent, setStackedCardsModalIsOpponent] = useState(false);
  const [boostFromHandTargetCard, setBoostFromHandTargetCard] = useState<CardInGame | null>(null);
  const [boostFromDiscardTargetCard, setBoostFromDiscardTargetCard] = useState<CardInGame | null>(null);
  const [boostFromBoardTargetCard, setBoostFromBoardTargetCard] = useState<CardInGame | null>(null);
  const [alterTargetCard, setAlterTargetCard] = useState<CardInGame | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showPlaymatModal, setShowPlaymatModal] = useState(false);
  const [showSearchDeck, setShowSearchDeck] = useState(false);
  const [isSearchDeckMinimized, setIsSearchDeckMinimized] = useState(false);
  const [searchDeckCards, setSearchDeckCards] = useState<CardInGame[] | null>(null);
  const [handCardSelected, setHandCardSelected] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  // Discard pile modal state
  const [showDiscardPile, setShowDiscardPile] = useState(false);
  const [duelNotifications, setDuelNotifications] = useState<DuelNotification[]>([]);
  // Persistent action card state (ACTION cards that stay visible until dismissed)
  const [activeActionCard, setActiveActionCard] = useState<ActiveActionCard | null>(null);
  // Drag state from hand - passed to child components for contextual drop zones
  const [isDraggingFromHand, setIsDraggingFromHand] = useState(false);
  const [draggedCard, setDraggedCard] = useState<CardInGame | null>(null);
  const [dragPointerPosition, setDragPointerPosition] = useState<{ x: number; y: number } | null>(null);
  const [dragVelocity, setDragVelocity] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastDragPositionRef = useRef<{ x: number; y: number; time: number } | null>(null);
  // Drag state from board - for dragging board cards to other zones
  const [isDraggingFromBoard, setIsDraggingFromBoard] = useState(false);
  const [draggedBoardCard, setDraggedBoardCard] = useState<CardInGame | null>(null);
  const isTouchDevice = useIsTouchDevice();
  // Team logo background color (for non-transparent logos)
  const [playerLogoBackgroundColor, setPlayerLogoBackgroundColor] = useState<string | null>(null);

  // DnD sensors - only activate after small movement to differentiate from click
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Track pointer position and velocity during drag for natural DragOverlay effect
  useEffect(() => {
    if (!draggedCard && !draggedBoardCard) {
      setDragPointerPosition(null);
      setDragVelocity({ x: 0, y: 0 });
      lastDragPositionRef.current = null;
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const now = Date.now();
      const newPos = { x: e.clientX, y: e.clientY };

      // Calculate velocity based on position delta
      if (lastDragPositionRef.current) {
        const dt = Math.max(1, now - lastDragPositionRef.current.time);
        const vx = (newPos.x - lastDragPositionRef.current.x) / dt * 16; // Normalize to ~60fps
        const vy = (newPos.y - lastDragPositionRef.current.y) / dt * 16;
        // Smooth velocity with exponential moving average
        setDragVelocity(prev => ({
          x: prev.x * 0.7 + vx * 0.3,
          y: prev.y * 0.7 + vy * 0.3,
        }));
      }

      lastDragPositionRef.current = { ...newPos, time: now };
      setDragPointerPosition(newPos);
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [draggedCard, draggedBoardCard]);

  // Floating action cards state
  interface FloatingActionCardData {
    id: string;
    imageUrl: string;
    position: 'top' | 'bottom';
    variant?: 'action' | 'played' | 'inked' | 'reveal' | 'alter' | 'discard';
    label?: string;
  }
  const [floatingActionCards, setFloatingActionCards] = useState<FloatingActionCardData[]>([]);
  // Rematch state
  const [rematchPending, setRematchPending] = useState(false);
  const [rematchInvite, setRematchInvite] = useState<{ newRoomId: string; initiatorName: string } | null>(null);
  const [duelOptions, setDuelOptions] = useState<DuelOptions>(() => {
    const saved = localStorage.getItem('duelOptions');
    if (saved) {
      try {
        return { ...DEFAULT_DUEL_OPTIONS, ...JSON.parse(saved) };
      } catch {
        return DEFAULT_DUEL_OPTIONS;
      }
    }
    return DEFAULT_DUEL_OPTIONS;
  });

  // Save options to localStorage when they change
  const handleUpdateOptions = useCallback((newOptions: DuelOptions) => {
    setDuelOptions(newOptions);
    localStorage.setItem('duelOptions', JSON.stringify(newOptions));
  }, []);

  // Sync forceTouchMode option with the module-level override
  useEffect(() => {
    setForceTouchMode(duelOptions.forceTouchMode);
    return () => setForceTouchMode(false);
  }, [duelOptions.forceTouchMode]);

  // Responsive sidebar: collapse on smaller screens
  useEffect(() => {
    const handleResize = () => {
      setSidebarExpanded(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Block browser context menu on the game page (right-click is used for card zoom)
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // Side panel resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      const newWidth = window.innerWidth - e.clientX;
      // Min 240px, Max 560px
      setSidePanelWidth(Math.min(560, Math.max(240, newWidth)));
    };

    const handleMouseUp = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Opponent scry state (when they reveal their scry)
  const [opponentScryState, setOpponentScryState] = useState<{ playerNumber: 1 | 2; scryState: ScryState } | null>(null);
  // Scry minimized state (to temporarily hide scry panel and view board)
  const [isScryMinimized, setIsScryMinimized] = useState(false);

  // Turn overlay animations
  const [showYourTurnOverlay, setShowYourTurnOverlay] = useState(false);
  const [showOpponentTurnOverlay, setShowOpponentTurnOverlay] = useState(false);
  const [turnOverlayPlayer, setTurnOverlayPlayer] = useState<1 | 2 | null>(null);

  // Game hook
  const {
    room,
    gameState,
    history,
    isLoading,
    isSpectator,
    myPlayerNumber,
    isMyTurn,
    myState,
    opponentState,
    localScryState,
    updateStateFromSync,
    updateRoomOptions,
    addSpectator,
    removeSpectator,
    addHistoryEntry,
    clearHistoryCardInfo,
    clearHandRevealedFlags,
    drawStartingHand,
    processMulligan,
    finishMulligan,
    drawCard,
    playCard,
    inkCard,
    tapCard,
    discardCard,
    moveFromHandToDeck,
    moveToDiscard,
    returnToHand,
    moveToDeck,
    moveFromDiscardToHand,
    moveFromDiscardToInk,
    moveFromDiscardToDeck,
    moveFromDiscardToBoard,
    moveFromInkToHand,
    moveFromInkToDiscard,
    moveFromInkToBoard,
    moveFromInkToDeck,
    addMarker,
    removeMarker,
    modifyDamage,
    moveToLocation,
    leaveLocation,
    startScry,
    moveScryCard,
    reorderScryZone,
    completeScry,
    cancelScry,
    digDeeperScry,
    revealScryCard,
    toggleScryRevealed,
    revealTopCard,
    revealHandCard,
    revealFullHand,
    chooseOpponentHandCards,
    chooseOpponentBoardCards,
    chooseOwnBoardCards,
    shuffleDeck,
    startSearchDeck,
    searchDeckAction,
    revealInkCards,
    nextTurn,
    updateLore,
    surrender,
    declareVictory,
    respondToVictoryClaim,
    declareDraw,
    respondToDrawClaim,
    boostFromDeck,
    boostFromHand,
    boostFromDiscard,
    boostFromBoard,
    revealStackedCard,
    moveStackedCard,
    alterFromHand,
    fetchGameState,
  } = useDuelGame({
    roomId: roomId,
    onError: (error) => showToast(error, 'error'),
  });

  // Restore victory/draw claim state from gameState on mount/reconnect
  // Use a ref to track if we've done initial restoration to avoid flickering
  const hasRestoredClaimState = useRef(false);

  useEffect(() => {
    if (!gameState) return;

    // Only restore once on initial load, socket events will handle updates after that
    if (hasRestoredClaimState.current) return;

    const isSpectatorState = 'isSpectator' in gameState;

    // Restore victory claim state from server
    if (gameState.victoryClaimBy) {
      hasRestoredClaimState.current = true;
      setVictoryClaimBy(gameState.victoryClaimBy);
      // For spectators, always show the modal; for players, only if it's not their own claim
      if (isSpectatorState || gameState.victoryClaimBy !== myPlayerNumber) {
        setShowVictoryModal(true);
      }
    }

    // Restore draw claim state from server
    if (gameState.drawClaimBy) {
      hasRestoredClaimState.current = true;
      setDrawClaimBy(gameState.drawClaimBy);
      // For spectators, always show the modal; for players, only if it's not their own claim
      if (isSpectatorState || gameState.drawClaimBy !== myPlayerNumber) {
        setShowDrawModal(true);
      }
    }
  }, [gameState, myPlayerNumber]);

  // Handle room status on load (COMPLETED or BETWEEN_GAMES)
  useEffect(() => {
    if (!room) return;

    // If match is completed, show end screen
    if (room.status === 'COMPLETED' && !gameEnded) {
      // Determine the winner from room data
      const lastGameResult = room.gameResults?.[room.gameResults.length - 1];
      const winnerId = room.winner?.id || lastGameResult?.winnerId || '';
      const reason = lastGameResult?.reason || 'victory_confirmed';

      setGameEnded(true);
      setWinner({ id: winnerId, reason });
      setMatchInfo({
        matchComplete: true,
        matchScore: {
          player1Wins: room.player1Wins,
          player2Wins: room.player2Wins,
          draws: room.draws,
        },
      });
    }

    // If between games (BO3/BO5) and game just ended, show end screen instead of auto-redirecting
    // The user will click "Next Game" to go to the room page
    if (room.status === 'BETWEEN_GAMES' && !gameEnded) {
      // Determine the winner from room data (last game result)
      const lastGameResult = room.gameResults?.[room.gameResults.length - 1];
      const winnerId = lastGameResult?.winnerId || '';
      const reason = lastGameResult?.reason || 'victory_confirmed';

      setGameEnded(true);
      setWinner({ id: winnerId, reason });
      setMatchInfo({
        matchComplete: false,
        matchScore: {
          player1Wins: room.player1Wins,
          player2Wins: room.player2Wins,
          draws: room.draws,
        },
      });
    }
  }, [room, gameEnded]);

  // Extract background color from player's team logo (for non-transparent logos)
  useEffect(() => {
    if (isSpectator || !room || !myPlayerNumber) {
      setPlayerLogoBackgroundColor(null);
      return;
    }
    const teamLogoUrl = myPlayerNumber === 1 ? room.host?.team?.logoUrl : room.guest?.team?.logoUrl;
    const fullUrl = getTeamLogoFullUrl(teamLogoUrl);
    if (fullUrl) {
      extractEdgeColor(fullUrl).then(setPlayerLogoBackgroundColor);
    } else {
      setPlayerLogoBackgroundColor(null);
    }
  }, [room, myPlayerNumber, isSpectator]);

  // Reset scry minimized state when a new scry starts
  useEffect(() => {
    if (localScryState?.isActive) {
      setIsScryMinimized(false);
    }
  }, [localScryState?.isActive]);

  // Reset search deck minimized state when search deck opens
  useEffect(() => {
    if (showSearchDeck) {
      setIsSearchDeckMinimized(false);
    }
  }, [showSearchDeck]);

  // Socket connection
  const {
    isConnected,
    playmats,
    updatePlaymat,
    actions: socketActions,
  } = useDuelSocket({
    roomId: roomId,
    events: {
      onStateSync: (state) => {
        // State is now sent directly via Socket.IO after each action
        updateStateFromSync(state);

        // Restore activeActionCard from state (for reconnection)
        if (state.activeActionCard) {
          setActiveActionCard(state.activeActionCard);
        }

        // Prefetch card names for all cards in the game state to ensure
        // translated names are cached before any card reveal actions
        const cardIds: string[] = [];
        if ('myState' in state && state.myState) {
          // Player state - has direct access to all cards
          const myState = state.myState;
          myState.hand.forEach(c => cardIds.push(c.cardId));
          myState.deck.forEach(c => cardIds.push(c.cardId));
          myState.board.forEach(c => cardIds.push(c.cardId));
          myState.inkZone.forEach(c => cardIds.push(c.cardId));
          myState.discard.forEach(c => cardIds.push(c.cardId));
        }
        if ('opponentState' in state && state.opponentState) {
          // Opponent state - board and discard cards have cardId
          const oppState = state.opponentState;
          oppState.board.forEach(c => cardIds.push(c.cardId));
          oppState.discard.forEach(c => cardIds.push(c.cardId));
        }
        if (cardIds.length > 0) {
          prefetchCardNames(queryClient, cardIds, language);
        }
      },
      onActionPerformed: (action) => {
        // Show notification for shuffle
        if (action.type === 'SHUFFLE_DECK') {
          addDuelNotification('SHUFFLE_DECK', t.duel.notificationLabels.shuffle, undefined, action.playerNumber);
        }
        // Get card data for notifications
        const card = action.data?.card as CardInGame | undefined;
        const cardImage = card?.card?.imageUrl
          ? getLocalizedImageUrl({ imageUrl: card.card.imageUrl, imageUrls: card.card.imageUrls }, language)
          : undefined;
        const cardInstanceId = card?.instanceId;

        // Check if opponent played/discarded/inked a card that was in our chosen selection
        const isOpponentAction = action.playerNumber !== myPlayerNumber;
        const wasChosenByMe = cardInstanceId && chosenHandCardInstanceIds.includes(cardInstanceId);

        // Actions from hand that we track for chosen card verification
        if (action.type === 'PLAY_CARD' && card) {
          addDuelNotification('PLAY_CARD', t.duel.notificationLabels.play, cardImage, action.playerNumber);
          if (isOpponentAction && wasChosenByMe) {
            // Remove from chosen list
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          }

          // Show floating card for non-ACTION played cards
          // ACTION cards (goesToDiscard) are handled by PersistentActionCard
          const goesToDiscard = action.data?.goesToDiscard as boolean;
          if (cardImage && !goesToDiscard) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `played-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, { id: cardId, imageUrl: cardImage, position, variant: 'played' }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }
        if (action.type === 'DISCARD_CARD' && card) {
          addDuelNotification('DISCARD_CARD', t.duel.notificationLabels.discard, cardImage, action.playerNumber);
          if (isOpponentAction && wasChosenByMe) {
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          }

          // Show floating card for discard
          if (cardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `discard-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: cardImage,
              position,
              variant: 'discard'
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }
        if (action.type === 'INK_CARD_FROM_HAND') {
          addDuelNotification('INK_CARD', t.duel.notificationLabels.ink, cardImage, action.playerNumber);
          if (isOpponentAction && card && wasChosenByMe) {
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          }

          // Show floating card for ink (revealed or hidden)
          const wasRevealed = action.data?.revealed as boolean;
          const isMyAction = action.playerNumber === myPlayerNumber;
          const position = isSpectator
            ? (action.playerNumber === 1 ? 'top' : 'bottom')
            : (isMyAction ? 'bottom' : 'top');

          const cardId = `inked-${Date.now()}`;
          setFloatingActionCards(prev => [...prev, {
            id: cardId,
            imageUrl: wasRevealed && cardImage ? cardImage : '/card-back.png',
            position,
            variant: 'inked'
          }]);

          setTimeout(() => {
            setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
          }, 2000);
        }
        if (action.type === 'INK_CARD_FROM_DECK') {
          addDuelNotification('INK_CARD', 'Top deck', undefined, action.playerNumber);
        }

        if (action.type === 'MOVE_TO_HAND') {
          addDuelNotification('MOVE_TO_HAND', t.duel.notificationLabels.toHand, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_TO_DISCARD') {
          addDuelNotification('MOVE_TO_DISCARD', t.duel.notificationLabels.discard, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_TO_DECK') {
          // Use different arrows based on deck position: ↑ top, ↓ bottom, → shuffle
          const position = action.data?.position as string;
          const arrow = position === 'top' ? '↑' : position === 'bottom' ? '↓' : '→';
          // Show card image if available (board cards always have image data)
          addDuelNotification('MOVE_TO_DECK', `${arrow} Deck`, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_HAND_TO_DECK') {
          // Use different arrows based on deck position: ↖ top, ↙ bottom, ← shuffle
          const position = action.data?.position as string;
          const arrow = position === 'top' ? '↖' : position === 'bottom' ? '↙' : '←';
          // Only show image if card was revealed (use wasRevealed from action data)
          const wasRevealed = action.data?.wasRevealed;
          addDuelNotification('MOVE_TO_DECK', `${arrow} ${t.duel.notificationLabels.revealFromHand}`, wasRevealed ? cardImage : undefined, action.playerNumber);
        }
        if (action.type === 'INK_CARD_FROM_BOARD') {
          addDuelNotification('INK_CARD', t.duel.notificationLabels.toInk, cardImage, action.playerNumber);
        }
        // Notifications for movements from discard
        if (action.type === 'MOVE_FROM_DISCARD_TO_HAND') {
          addDuelNotification('MOVE_FROM_DISCARD_TO_HAND', '← ' + t.duel.notificationLabels.fromDiscard, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_INK') {
          addDuelNotification('MOVE_FROM_DISCARD_TO_INK', '← ' + t.duel.notificationLabels.fromDiscard, cardImage, action.playerNumber);

          // Show floating card for ink from discard
          if (cardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `inked-discard-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: cardImage,
              position,
              variant: 'inked',
              label: t.duel.notificationLabels.fromDiscard
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_DECK') {
          const position = action.data?.position as string;
          const arrow = position === 'top' ? '↑' : position === 'bottom' ? '↓' : '→';
          addDuelNotification('MOVE_FROM_DISCARD_TO_DECK', `${arrow} ${t.duel.notificationLabels.fromDiscard}`, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_BOARD') {
          addDuelNotification('MOVE_FROM_DISCARD_TO_BOARD', '← ' + t.duel.notificationLabels.fromDiscard, cardImage, action.playerNumber);

          // Show floating card for non-ACTION cards played from discard
          // ACTION cards (goesToDiscard) are handled by PersistentActionCard
          const goesToDiscard = action.data?.goesToDiscard as boolean;
          if (cardImage && !goesToDiscard) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `played-discard-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: cardImage,
              position,
              variant: 'played',
              label: t.duel.notificationLabels.fromDiscard
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }
        // Notifications for movements from ink
        if (action.type === 'MOVE_FROM_INK_TO_HAND') {
          // No card image - hand is secret
          addDuelNotification('MOVE_FROM_INK_TO_HAND', '← ' + t.duel.notificationLabels.fromInk, undefined, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_INK_TO_DISCARD') {
          // Show card image - discard is public
          addDuelNotification('MOVE_FROM_INK_TO_DISCARD', '← ' + t.duel.notificationLabels.fromInk, cardImage, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_INK_TO_DECK') {
          const position = action.data?.position as string;
          const arrow = position === 'top' ? '↑' : position === 'bottom' ? '↓' : '→';
          // No card image - deck is secret
          addDuelNotification('MOVE_FROM_INK_TO_DECK', `${arrow} ${t.duel.notificationLabels.fromInk}`, undefined, action.playerNumber);
        }
        if (action.type === 'MOVE_FROM_INK_TO_BOARD') {
          // Show card image - board is public
          addDuelNotification('MOVE_FROM_INK_TO_BOARD', '← ' + t.duel.notificationLabels.fromInk, cardImage, action.playerNumber);

          // Show floating card for non-ACTION cards played from ink
          // ACTION cards (goesToDiscard) are handled by PersistentActionCard
          const goesToDiscard = action.data?.goesToDiscard as boolean;
          if (cardImage && !goesToDiscard) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `played-ink-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: cardImage,
              position,
              variant: 'played',
              label: t.duel.notificationLabels.fromInk
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }

        // Boost notifications (cardImageUrl is the target card being boosted)
        if (action.type === 'BOOST_FROM_DECK' || action.type === 'BOOST_FROM_HAND' || action.type === 'BOOST_FROM_DISCARD' || action.type === 'BOOST_FROM_BOARD') {
          const boostCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : undefined;
          const boostLabels: Record<string, string> = {
            'BOOST_FROM_DECK': t.duel.notificationLabels.boostDeck,
            'BOOST_FROM_HAND': t.duel.notificationLabels.boostHand,
            'BOOST_FROM_DISCARD': t.duel.notificationLabels.boostDiscard,
            'BOOST_FROM_BOARD': t.duel.notificationLabels.boostBoard,
          };
          addDuelNotification(action.type, boostLabels[action.type] || t.duel.notificationLabels.boost, boostCardImage, action.playerNumber);
        }

        // Move stacked card to board notification
        if (action.type === 'MOVE_STACKED_TO_BOARD') {
          const stackedCard = action.data?.stackedCard as CardInGame | undefined;
          const stackedCardImage = stackedCard?.card?.imageUrl
            ? getLocalizedImageUrl({ imageUrl: stackedCard.card.imageUrl, imageUrls: stackedCard.card.imageUrls }, language)
            : undefined;
          addDuelNotification('MOVE_STACKED_TO_BOARD', '← Boost', stackedCardImage, action.playerNumber);

          // Show floating card for non-ACTION cards played from stacked cards
          // ACTION cards (goesToDiscard) are handled by PersistentActionCard
          const goesToDiscard = action.data?.goesToDiscard as boolean;
          if (stackedCardImage && !goesToDiscard) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `played-stacked-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: stackedCardImage,
              position,
              variant: 'played',
              label: 'Boost'
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }

        // Alter notification (newCardImageUrl is the card played from hand)
        if (action.type === 'ALTER_FROM_HAND') {
          const alterCardImage = action.data?.newCardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.newCardImageUrl as string, imageUrls: action.data.newCardImageUrls as Record<string, string> | undefined }, language)
            : undefined;
          addDuelNotification('ALTER_FROM_HAND', t.duel.notificationLabels.alter, alterCardImage, action.playerNumber);

          // Show floating card for alter
          if (alterCardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `alter-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: alterCardImage,
              position,
              variant: 'alter',
              label: t.duel.notificationLabels.alter
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }

        // Reveal stacked card notification (from boost)
        if (action.type === 'REVEAL_STACKED_CARD') {
          const stackedCard = action.data?.stackedCard as { card?: { imageUrl?: string; imageUrls?: Record<string, string>; fullName?: string; name?: string } } | undefined;
          const stackedCardImage = stackedCard?.card?.imageUrl
            ? getLocalizedImageUrl({ imageUrl: stackedCard.card.imageUrl, imageUrls: stackedCard.card.imageUrls }, language)
            : undefined;
          addDuelNotification('REVEAL_STACKED_CARD', t.duel.notificationLabels.revealFromBoost, stackedCardImage, action.playerNumber);

          // Show floating card for reveal from boost
          if (stackedCardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const cardId = `reveal-boost-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: stackedCardImage,
              position,
              variant: 'reveal',
              label: t.duel.notificationLabels.revealFromBoost
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 3000);
          }
        }

        // Ink tap/untap notifications with aggregation (tap and untap can cancel each other)
        if ((action.type === 'TAP_CARD' || action.type === 'UNTAP_CARD') && action.data?.from === 'ink') {
          const playerName = action.playerNumber === 1
            ? getPlayerDisplayName(room?.host)
            : getPlayerDisplayName(room?.guest);
          const isTap = action.type === 'TAP_CARD';

          setDuelNotifications(prev => {
            const lastNotif = prev[0];
            const lastNotifPlayer = lastNotif?.id?.startsWith('ink-action-') ? parseInt(lastNotif.id.split('-')[2], 10) : null;
            const isInkNotif = lastNotif?.actionType === 'TAP_CARD' || lastNotif?.actionType === 'UNTAP_CARD';
            const isRecentNotif = lastNotif?.timestamp && (Date.now() - lastNotif.timestamp) < 2000; // 2 second window

            // If last notification is a recent ink action from the same player
            if (isInkNotif && lastNotifPlayer === action.playerNumber && isRecentNotif) {
              const currentCount = parseInt(lastNotif.label, 10) || 1;
              const isSameAction = lastNotif.actionType === action.type;

              if (isSameAction) {
                // Same action type: increment
                const newCount = currentCount + 1;
                return [{ ...lastNotif, label: `${newCount}`, timestamp: Date.now() }, ...prev.slice(1)].slice(0, 30);
              } else {
                // Opposite action type: decrement
                const newCount = currentCount - 1;
                if (newCount === 0) {
                  // Counter reaches 0, remove notification
                  return prev.slice(1);
                } else if (newCount < 0) {
                  // Counter goes negative, flip the action type
                  return [{ ...lastNotif, actionType: action.type, label: `${Math.abs(newCount)}`, timestamp: Date.now() }, ...prev.slice(1)].slice(0, 30);
                }
                return [{ ...lastNotif, label: `${newCount}`, timestamp: Date.now() }, ...prev.slice(1)].slice(0, 30);
              }
            }

            // Create new notification
            return [{
              id: `ink-action-${action.playerNumber}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              actionType: isTap ? 'TAP_CARD' : 'UNTAP_CARD',
              label: '1',
              playerNumber: action.playerNumber,
              playerName,
              timestamp: Date.now(),
            }, ...prev].slice(0, 30);
          });
        }

        // Board card tap/untap notifications
        if (action.type === 'TAP_CARD' && action.data?.from === 'board') {
          const tapCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : undefined;
          addDuelNotification('TAP_CARD', t.duel.notificationLabels.tap, tapCardImage, action.playerNumber);
        }

        if (action.type === 'UNTAP_CARD' && action.data?.from === 'board') {
          const untapCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : undefined;

          // Check if the last notification is a TAP_CARD for the same card - if so, remove it and don't add untap
          setDuelNotifications(prev => {
            if (prev.length > 0) {
              const lastNotif = prev[0];
              if (lastNotif.actionType === 'TAP_CARD' &&
                  lastNotif.playerNumber === action.playerNumber &&
                  lastNotif.imageUrl === untapCardImage) {
                // Remove the tap notification, don't add untap
                return prev.slice(1);
              }
            }
            // Otherwise add the untap notification normally
            const notification: DuelNotification = {
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              actionType: 'UNTAP_CARD',
              label: t.duel.notificationLabels.untap,
              imageUrl: untapCardImage,
              playerNumber: action.playerNumber,
              playerName: action.playerNumber
                ? (action.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest))
                : undefined,
              timestamp: Date.now(),
            };
            return [notification, ...prev].slice(0, 30);
          });
        }

        // Scry notification (for all players including the one scrying)
        if (action.type === 'SCRY_START' && action.data?.count) {
          addDuelNotification('SCRY', String(action.data.count), undefined, action.playerNumber);
        }

        // Scry dig deeper: increment the last SCRY notification count
        if (action.type === 'SCRY_DIG_DEEPER') {
          setDuelNotifications(prev => {
            const lastScryIndex = prev.findIndex(n => n.actionType === 'SCRY');
            if (lastScryIndex !== -1) {
              const updated = [...prev];
              const currentCount = parseInt(updated[lastScryIndex].label) || 0;
              updated[lastScryIndex] = {
                ...updated[lastScryIndex],
                label: String(currentCount + 1),
              };
              return updated;
            }
            return prev;
          });
        }

        // Search deck notifications
        if (action.type === 'SEARCH_DECK_START') {
          addDuelNotification('SEARCH_DECK_START', t.duel.notificationLabels.searchDeck, undefined, action.playerNumber);
        }
        if (action.type === 'SEARCH_DECK_TO_HAND') {
          // Hand is secret, no card image
          addDuelNotification('SEARCH_DECK_TO_HAND', '← ' + t.duel.notificationLabels.fromDeck, undefined, action.playerNumber);
        }
        if (action.type === 'SEARCH_DECK_TO_HAND_REVEALED') {
          const searchCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : cardImage;
          addDuelNotification('SEARCH_DECK_TO_HAND_REVEALED', '← ' + t.duel.notificationLabels.fromDeck, searchCardImage, action.playerNumber);
        }
        if (action.type === 'SEARCH_DECK_TO_BOARD') {
          const searchCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : cardImage;
          addDuelNotification('SEARCH_DECK_TO_BOARD', '← ' + t.duel.notificationLabels.fromDeck, searchCardImage, action.playerNumber);

          // Show floating card for play from deck
          if (searchCardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const floatingCardId = `played-deck-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: floatingCardId,
              imageUrl: searchCardImage,
              position,
              variant: 'played',
              label: t.duel.notificationLabels.fromDeck
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== floatingCardId));
            }, 2000);
          }
        }
        if (action.type === 'SEARCH_DECK_TO_INK') {
          const searchCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : cardImage;
          addDuelNotification('SEARCH_DECK_TO_INK', '← ' + t.duel.notificationLabels.fromDeck, searchCardImage, action.playerNumber, undefined, undefined, undefined, action.turn);

          // Show floating card for ink from deck
          if (searchCardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const floatingCardId = `inked-deck-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: floatingCardId,
              imageUrl: searchCardImage,
              position,
              variant: 'inked',
              label: t.duel.notificationLabels.fromDeck
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== floatingCardId));
            }, 2000);
          }
        }
        if (action.type === 'SEARCH_DECK_TO_INK_HIDDEN') {
          // Hidden ink, no card image in notification
          addDuelNotification('SEARCH_DECK_TO_INK_HIDDEN', '← ' + t.duel.notificationLabels.fromDeck, undefined, action.playerNumber);

          // Show floating card with card-back for hidden ink from deck
          const isMyAction = action.playerNumber === myPlayerNumber;
          const position = isSpectator
            ? (action.playerNumber === 1 ? 'top' : 'bottom')
            : (isMyAction ? 'bottom' : 'top');

          const floatingCardId = `inked-deck-hidden-${Date.now()}`;
          setFloatingActionCards(prev => [...prev, {
            id: floatingCardId,
            imageUrl: '/card-back.png',
            position,
            variant: 'inked',
            label: t.duel.notificationLabels.fromDeck
          }]);

          setTimeout(() => {
            setFloatingActionCards(prev => prev.filter(c => c.id !== floatingCardId));
          }, 2000);
        }
        if (action.type === 'SEARCH_DECK_TO_DISCARD') {
          const searchCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : cardImage;
          addDuelNotification('SEARCH_DECK_TO_DISCARD', '← ' + t.duel.notificationLabels.fromDeck, searchCardImage, action.playerNumber);

          // Show floating card for discard from deck
          if (searchCardImage) {
            const isMyAction = action.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (action.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyAction ? 'bottom' : 'top');

            const floatingCardId = `discard-deck-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: floatingCardId,
              imageUrl: searchCardImage,
              position,
              variant: 'discard',
              label: t.duel.notificationLabels.fromDeck
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== floatingCardId));
            }, 2000);
          }
        }

        // Marker notification
        if (action.type === 'ADD_MARKER' && action.data?.marker) {
          const markerCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : undefined;
          const marker = action.data.marker as { type: string; value?: number | string };
          if (marker.type === 'color') {
            // Color marker: use special action type with color name as label (for ColorIcon)
            addDuelNotification('ADD_COLOR_MARKER', String(marker.value || ''), markerCardImage, action.playerNumber);
          } else {
            // Damage or other markers
            const markerLabel = marker.type === 'damage'
              ? `+${marker.value}`
              : `${marker.type}${marker.value ? `: ${marker.value}` : ''}`;
            addDuelNotification('ADD_MARKER', markerLabel, markerCardImage, action.playerNumber);
          }
        }

        // Modify damage notification (shows delta)
        if (action.type === 'MODIFY_DAMAGE') {
          const markerCardImage = action.data?.cardImageUrl
            ? getLocalizedImageUrl({ imageUrl: action.data.cardImageUrl as string, imageUrls: action.data.cardImageUrls as Record<string, string> | undefined }, language)
            : undefined;
          const delta = action.data?.delta as number;
          const deltaStr = delta > 0 ? `+${delta}` : String(delta);
          addDuelNotification('MODIFY_DAMAGE', deltaStr, markerCardImage, action.playerNumber);
        }

        // Track ink actions for turn counter
        const isInkAction = ['INK_CARD_FROM_HAND', 'INK_CARD_FROM_DECK', 'INK_CARD_FROM_BOARD', 'MOVE_FROM_DISCARD_TO_INK', 'SEARCH_DECK_TO_INK', 'SEARCH_DECK_TO_INK_HIDDEN'].includes(action.type);
        if (isInkAction) {
          // INK_CARD_FROM_BOARD may include stacked cards, use inkedCount if available
          const inkedCount = typeof action.data?.inkedCount === 'number' ? action.data.inkedCount : 1;
          if (action.playerNumber === myPlayerNumber) {
            setMyInkedThisTurn(prev => prev + inkedCount);
          } else {
            setOpponentInkedThisTurn(prev => prev + inkedCount);
          }
        }

        // Add to history in real-time (skip non-game actions)
        const skipActions = ['JOIN_ROOM', 'SELECT_DECK'];
        if (!skipActions.includes(action.type)) {
          const player = action.playerNumber === 1 ? room?.host : room?.guest;
          if (player) {
            addHistoryEntry({
              id: `${action.type}-${action.timestamp}-${Math.random()}`,
              roomId: room?.id || '',
              playerId: action.playerId,
              turn: action.turn,
              actionType: action.type as DuelActionType,
              actionData: action.data,
              timestamp: action.timestamp,
              player: {
                id: player.id,
                username: getPlayerDisplayName(player),
              },
            });
          }
        }
      },
      onTurnChanged: (data) => {
        // Show turn notification for everyone
        addDuelNotification('NEXT_TURN', `${data.turn}`, undefined, data.activePlayer as 1 | 2);
        // Reset ink counters on turn change
        setMyInkedThisTurn(0);
        setOpponentInkedThisTurn(0);
        // Hide revealed ink/hand card images from notifications (privacy after turn ends)
        setDuelNotifications(prev => prev.map(notif => {
          if ((notif.actionType === 'INK_CARD' || notif.actionType === 'REVEAL_CARD' || notif.actionType === 'REVEAL_HAND_CARD') && notif.imageUrl) {
            return { ...notif, imageUrl: undefined };
          }
          return notif;
        }));
        // Clear revealed hand cards on turn change (privacy after turn ends)
        setOpponentRevealedHandCards([]);
        setPlayer2RevealedHandCards([]);
        // Clear card info from history for revealed hand cards (privacy after turn ends)
        clearHistoryCardInfo(['REVEAL_HAND_CARD', 'REVEAL_CARD']);
        // Clear revealed flags on hand cards (removes amber border)
        clearHandRevealedFlags();
        // State is now synced via onStateSync, no need to refetch

        // Show turn overlay animation (skip turn 1 to avoid confusing first player)
        if (data.turn > 1) {
          if (isSpectator) {
            // For spectators: show which player's turn it is
            setTurnOverlayPlayer(data.activePlayer);
            setTimeout(() => setTurnOverlayPlayer(null), 2000);
          } else if (data.activePlayer === myPlayerNumber) {
            setShowYourTurnOverlay(true);
            setTimeout(() => setShowYourTurnOverlay(false), 2000);
          } else {
            setShowOpponentTurnOverlay(true);
            setTimeout(() => setShowOpponentTurnOverlay(false), 1500);
          }
        }
      },
      onLoreUpdated: (data) => {
        // Add or update lore notification with aggregation
        const deltaSign = data.delta > 0 ? '+' : '';
        const playerName = data.playerNumber === 1
          ? getPlayerDisplayName(room?.host)
          : getPlayerDisplayName(room?.guest);

        setDuelNotifications(prev => {
          // Check if the last notification is a lore notification from the same player
          // Use a custom property to track player for aggregation (stored in id prefix)
          const lastNotif = prev[0];
          const lastNotifPlayer = lastNotif?.id?.startsWith('lore-') ? parseInt(lastNotif.id.split('-')[1], 10) : null;

          if (lastNotif?.actionType === 'UPDATE_LORE' && lastNotifPlayer === data.playerNumber) {
            // Parse the current delta from the label (format: "Lore +X" or "Lore -X")
            const currentDelta = parseInt(lastNotif.label.replace(t.duel.notificationLabels.lore + ' ', ''), 10) || 0;
            const newDelta = currentDelta + data.delta;

            // If delta is 0, remove the notification entirely
            if (newDelta === 0) {
              return prev.slice(1);
            }

            const newDeltaSign = newDelta > 0 ? '+' : '';

            // Update the existing notification
            const updatedNotif = {
              ...lastNotif,
              label: `${t.duel.notificationLabels.lore} ${newDeltaSign}${newDelta}`,
              timestamp: Date.now(),
            };
            return [updatedNotif, ...prev.slice(1)].slice(0, 30);
          }

          // Create new notification with player encoded in id for aggregation
          const notification: DuelNotification = {
            id: `lore-${data.playerNumber}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            actionType: 'UPDATE_LORE',
            label: `${t.duel.notificationLabels.lore} ${deltaSign}${data.delta}`,
            playerNumber: data.playerNumber,
            playerName,
            timestamp: Date.now(),
          };
          return [notification, ...prev].slice(0, 30);
        });
      },
      onCardRevealed: async (data) => {
        const localizedCardImage = getLocalizedImageUrl({ imageUrl: data.card.imageUrl, imageUrls: data.card.imageUrls }, language);

        // Special handling for scry-to-ink: show ink notification with "Scry" label, no floating card
        if (data.context === 'scry-to-ink') {
          addDuelNotification('INK_CARD', t.duel.notificationLabels.revealFromScry || 'Scry', localizedCardImage, data.playerNumber);
          return;
        }

        // Skip ink context (handled by INK_CARD_FROM_HAND) and Boost context (has its own notification)
        if (!data.context.includes('ink') && data.context !== 'Boost') {
          // Determine the label based on context
          let contextLabel = '';
          if (data.context.includes('deck')) {
            contextLabel = t.duel.notificationLabels.revealFromDeck;
          } else if (data.context === 'scry-to-hand' || data.context === 'scry') {
            contextLabel = t.duel.notificationLabels.revealFromScry;
          } else if (data.context.includes('hand')) {
            contextLabel = t.duel.notificationLabels.revealFromHand;
          }
          addDuelNotification('REVEAL_CARD', contextLabel, localizedCardImage, data.playerNumber);

          // Show floating card for reveal (except full hand reveal and scry-to-hand which is handled separately)
          // scry-to-hand doesn't need a floating card as the card goes to hand
          if (localizedCardImage && data.context !== 'scry-to-hand') {
            const isMyReveal = data.playerNumber === myPlayerNumber;
            const position = isSpectator
              ? (data.playerNumber === 1 ? 'top' : 'bottom')
              : (isMyReveal ? 'bottom' : 'top');

            const cardId = `reveal-${Date.now()}`;
            setFloatingActionCards(prev => [...prev, {
              id: cardId,
              imageUrl: localizedCardImage,
              position,
              variant: 'reveal',
              label: contextLabel
            }]);

            setTimeout(() => {
              setFloatingActionCards(prev => prev.filter(c => c.id !== cardId));
            }, 2000);
          }
        }

        // If a player revealed a card from their hand (but not inked), add it to the revealed hand cards list
        // Cards that are inked go directly to ink zone, not displayed in hand
        if (data.context.includes('hand') && !data.context.includes('ink')) {
          const revealedCard = {
            instanceId: data.card.instanceId,
            cardId: data.card.cardId,
            name: data.card.name,
            imageUrl: data.card.imageUrl,
            imageUrls: data.card.imageUrls,
            handIndex: data.handIndex,
          };

          if (isSpectator) {
            // For spectators: add to the correct player's list based on playerNumber
            if (data.playerNumber === 1) {
              setOpponentRevealedHandCards(prev => {
                if (prev.some(c => c.instanceId === data.card.instanceId)) return prev;
                return [...prev, revealedCard];
              });
            } else {
              setPlayer2RevealedHandCards(prev => {
                if (prev.some(c => c.instanceId === data.card.instanceId)) return prev;
                return [...prev, revealedCard];
              });
            }
          } else if (data.playerNumber !== myPlayerNumber) {
            // For regular players: add to opponent's revealed cards
            setOpponentRevealedHandCards(prev => {
              if (prev.some(c => c.instanceId === data.card.instanceId)) return prev;
              return [...prev, revealedCard];
            });
          }
        }
      },
      onOpponentAction: (data) => {
        // Get opponent's info for history
        const opponentPlayer = data.playerNumber === 1 ? room?.host : room?.guest;
        // Show notification and animation for opponent draw actions
        if (data.type === 'DRAW_CARD') {
          // Aggregate consecutive draw notifications from the same player
          const playerName = data.playerNumber === 1
            ? getPlayerDisplayName(room?.host)
            : getPlayerDisplayName(room?.guest);

          setDuelNotifications(prev => {
            const lastNotif = prev[0];
            const lastNotifPlayer = lastNotif?.id?.startsWith('draw-') ? parseInt(lastNotif.id.split('-')[1], 10) : null;

            if (lastNotif?.actionType === 'DRAW_CARD' && lastNotifPlayer === data.playerNumber) {
              // Parse current count from label (just the number)
              const currentCount = parseInt(lastNotif.label, 10) || 1;
              const newCount = currentCount + 1;

              const updatedNotif = {
                ...lastNotif,
                label: `${newCount}`,
                timestamp: Date.now(),
              };
              return [updatedNotif, ...prev.slice(1)].slice(0, 30);
            }

            // Create new notification with player encoded in id for aggregation
            const notification: DuelNotification = {
              id: `draw-${data.playerNumber}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              actionType: 'DRAW_CARD',
              label: '1',
              playerNumber: data.playerNumber,
              playerName,
              timestamp: Date.now(),
            };
            return [notification, ...prev].slice(0, 30);
          });

          // For spectators, trigger animation on the correct player
          if (isSpectator) {
            if (data.playerNumber === 1) {
              setOpponentJustDrew(true);
              setTimeout(() => setOpponentJustDrew(false), 2500);
            } else {
              setPlayer2JustDrew(true);
              setTimeout(() => setPlayer2JustDrew(false), 2500);
            }
          } else {
            // For regular players, always trigger on opponent area
            setOpponentJustDrew(true);
            setTimeout(() => setOpponentJustDrew(false), 2500);
          }
        }
        // Note: SCRY_START notification is now handled in onActionPerformed (for all players)
        // Track opponent's scry ink actions and add to history
        if (data.type === 'SCRY_COMPLETE') {
          if (data.toInk && data.toInk > 0) {
            setOpponentInkedThisTurn(prev => prev + (data.toInk ?? 0));
          }
          // Add notification with scry destinations (replaces SCRY notification)
          addDuelNotification('SCRY_COMPLETE', '', undefined, data.playerNumber, 'SCRY', {
            toHand: data.toHand || 0,
            toTop: data.toTop || 0,
            toBottom: data.toBottom || 0,
            toInk: data.toInk || 0,
            toDiscard: data.toDiscard || 0,
            shuffled: data.shuffled || 0,
          });
          // Add scry complete to history for opponent/spectators
          if (opponentPlayer) {
            addHistoryEntry({
              id: `SCRY_COMPLETE-${Date.now()}-${Math.random()}`,
              roomId: room?.id || '',
              playerId: opponentPlayer.id,
              turn: gameState?.currentTurn || 1,
              actionType: 'SCRY_COMPLETE',
              actionData: {
                toHand: data.toHand || 0,
                toTop: data.toTop || 0,
                toBottom: data.toBottom || 0,
                toInk: data.toInk || 0,
                toDiscard: data.toDiscard || 0,
                shuffled: data.shuffled || 0,
              },
              timestamp: new Date().toISOString(),
              player: {
                id: opponentPlayer.id,
                username: getPlayerDisplayName(opponentPlayer),
              },
            });
          }
        }
      },
      onVictoryClaimed: (data) => {
        setVictoryClaimBy(data.claimedBy);
        if (data.claimedBy !== myPlayerNumber) {
          setShowVictoryModal(true);
        }
      },
      onVictoryResponse: (data) => {
        if (!data.confirmed) {
          addDuelNotification('INFO', t.duel.victory?.rejected || 'Victory rejected');
          setVictoryClaimBy(null);
        }
      },
      onDrawClaimed: (data) => {
        setDrawClaimBy(data.claimedBy);
        if (data.claimedBy !== myPlayerNumber) {
          setShowDrawModal(true);
        }
      },
      onDrawResponse: (data) => {
        if (!data.confirmed) {
          addDuelNotification('INFO', t.duel.draw?.rejected || 'Draw rejected');
          setDrawClaimBy(null);
        }
      },
      onGameResult: (data) => {
        // Game result received (victory confirmed, draw, etc.)
        setGameEnded(true);
        setWinner({ id: data.gameWinnerId || '', reason: data.reason });
        setMatchInfo({ matchComplete: data.matchComplete, matchScore: data.matchScore });
        // Reset claim states
        setVictoryClaimBy(null);
        setDrawClaimBy(null);
        setShowVictoryModal(false);
        setShowDrawModal(false);
        addDuelNotification(
          data.reason === 'surrender' ? 'SURRENDER' : data.reason === 'draw' ? 'GAME_END' : 'GAME_END',
          data.reason === 'surrender' ? t.duel.notificationLabels.surrender : data.reason === 'draw' ? (t.duel.draw?.result || 'Draw') : t.duel.notificationLabels.gameEnd
        );
      },
      onGameCompleted: (data) => {
        // Legacy event for backwards compatibility
        setGameEnded(true);
        setWinner({ id: data.winnerId || '', reason: data.reason });
        addDuelNotification(
          data.reason === 'surrender' ? 'SURRENDER' : 'GAME_END',
          data.reason === 'surrender' ? t.duel.notificationLabels.surrender : t.duel.notificationLabels.gameEnd
        );
      },
      onChatMessage: (message) => {
        chat.addMessage(message);
        if (!showChat) {
          const hasAvatar = message.senderAvatar && message.senderAvatar.trim() !== '';
          showToast(
            `${message.senderName}: ${message.content}`,
            'info',
            5000,
            {
              avatarUrl: hasAvatar ? message.senderAvatar! : undefined,
              avatarFallback: message.senderName || '?',
            }
          );
        }
      },
      onHandCardsChosen: (data) => {
        // For spectators: show chosen cards on the appropriate player's hand
        if (isSpectator) {
          addDuelNotification('CHOOSE_HAND', `${t.duel.notificationLabels.chooseHand} (${data.cardIndices.length})`, undefined, data.chooserPlayerNumber);

          if (data.targetPlayerNumber === 1) {
            // Player 1's hand is targeted (shown in top DuelOpponentArea)
            setPlayer1ChosenHandCardIndices(data.cardIndices);
            setTimeout(() => setPlayer1ChosenHandCardIndices([]), 5000);
          } else {
            // Player 2's hand is targeted (shown in bottom DuelOpponentArea)
            setPlayer2ChosenHandCardIndices(data.cardIndices);
            setTimeout(() => setPlayer2ChosenHandCardIndices([]), 5000);
          }
          return;
        }

        // If I'm the target player, show which cards were chosen
        if (data.targetPlayerNumber === myPlayerNumber) {
          setChosenHandCardIndices(data.cardIndices);
          addDuelNotification('CHOOSE_HAND', `${t.duel.notificationLabels.chooseHand} (${data.cardIndices.length})`, undefined, data.chooserPlayerNumber);
        }
        // If I'm the chooser, store the instanceIds to verify opponent's actions
        if (data.chooserPlayerNumber === myPlayerNumber) {
          setChosenHandCardInstanceIds(data.cardInstanceIds);
        }
      },
      onBoardCardsChosen: (data) => {
        // Helper to get card image from a board
        const getCardImageFromBoard = (board: CardInGame[] | undefined, instanceId: string) => {
          const card = board?.find(c => c.instanceId === instanceId);
          return card ? getLocalizedImageUrl(card.card, language) : undefined;
        };

        // For spectators: show targeting on the appropriate player's board
        if (isSpectator) {
          const spectatorGameState = gameState as SpectatorGameState;
          const targetBoard = data.targetPlayerNumber === 1
            ? spectatorGameState?.player1State?.board
            : spectatorGameState?.player2State?.board;

          // Check if this is self-targeting (chooser targets their own board)
          const isSelfTarget = data.chooserPlayerNumber === data.targetPlayerNumber;

          // Add one notification per card
          data.cardInstanceIds.forEach(instanceId => {
            const cardImage = getCardImageFromBoard(targetBoard, instanceId);
            addDuelNotification('TARGET_BOARD', '', cardImage, data.chooserPlayerNumber, undefined, undefined, isSelfTarget);
          });

          if (data.targetPlayerNumber === 1) {
            // Player 1's board is targeted (shown in top DuelOpponentArea)
            if (isSelfTarget) {
              setPlayer1SelfTargetedBoardCardIds(data.cardInstanceIds);
              setTimeout(() => setPlayer1SelfTargetedBoardCardIds([]), 5000);
            } else {
              setChosenBoardCardIds(data.cardInstanceIds);
              setTimeout(() => setChosenBoardCardIds([]), 5000);
            }
          } else {
            // Player 2's board is targeted (shown in bottom DuelOpponentArea)
            if (isSelfTarget) {
              setPlayer2SelfTargetedBoardCardIds(data.cardInstanceIds);
              setTimeout(() => setPlayer2SelfTargetedBoardCardIds([]), 5000);
            } else {
              setPlayer2TargetedBoardCardIds(data.cardInstanceIds);
              setTimeout(() => setPlayer2TargetedBoardCardIds([]), 5000);
            }
          }
          return;
        }

        // Check if this is self-targeting (chooser targets their own board)
        const isSelfTarget = data.chooserPlayerNumber === data.targetPlayerNumber;

        // If I'm the target player, show which of my board cards were chosen
        if (data.targetPlayerNumber === myPlayerNumber) {
          if (isSelfTarget) {
            // Self-targeting: use cyan/blue color
            setSelfTargetedBoardCardIds(data.cardInstanceIds);
            setTimeout(() => setSelfTargetedBoardCardIds([]), 5000);
          } else {
            // Opponent targeting my cards: use orange color
            setTargetedBoardCardIds(data.cardInstanceIds);
            setTimeout(() => setTargetedBoardCardIds([]), 5000);
          }
          // Add notification with image from my board
          data.cardInstanceIds.forEach(instanceId => {
            const cardImage = getCardImageFromBoard(myState?.board, instanceId);
            addDuelNotification('TARGET_BOARD', '', cardImage, data.chooserPlayerNumber, undefined, undefined, isSelfTarget);
          });
        }
        // If I'm NOT the target but something happened on opponent's board
        else if (data.targetPlayerNumber !== myPlayerNumber) {
          // If opponent targets their own cards, show cyan pulse on their board
          if (isSelfTarget) {
            setOpponentSelfTargetedBoardCardIds(data.cardInstanceIds);
            setTimeout(() => setOpponentSelfTargetedBoardCardIds([]), 5000);
          }
          // Get opponent's board to find card image
          const opponentBoard = opponentState?.board;
          data.cardInstanceIds.forEach(instanceId => {
            const cardImage = getCardImageFromBoard(opponentBoard, instanceId);
            addDuelNotification('TARGET_BOARD', '', cardImage, data.chooserPlayerNumber, undefined, undefined, isSelfTarget);
          });
        }
        // If I'm the chooser (and not self-targeting), update the chosen IDs for visual feedback
        if (data.chooserPlayerNumber === myPlayerNumber && !isSelfTarget) {
          setChosenBoardCardIds(data.cardInstanceIds);
          setTimeout(() => setChosenBoardCardIds([]), 5000);
        }
      },
      onFullHandRevealed: (data) => {
        // If opponent revealed their hand, show it
        if (data.playerNumber !== myPlayerNumber) {
          setOpponentRevealedHandCards(data.cards);
          addDuelNotification('REVEAL_HAND', t.duel.notificationLabels.revealHand, undefined, data.playerNumber);
        }
        // Add to history
        const player = data.playerNumber === 1 ? room?.host : room?.guest;
        if (player) {
          addHistoryEntry({
            id: `REVEAL_FULL_HAND-${Date.now()}-${Math.random()}`,
            roomId: room?.id || '',
            playerId: player.id,
            turn: gameState?.currentTurn || 1,
            actionType: 'REVEAL_FULL_HAND',
            actionData: { cardCount: data.cards.length },
            timestamp: new Date().toISOString(),
            player: { id: player.id, username: player.username, discordUsername: player.discordUsername },
          });
        }
      },
      onInkCardsRevealed: (data) => {
        // Show ink cards revealed (either by opponent or by self for confirmation)
        setRevealedInkCards(data.cards);
        setRevealedInkCardsPlayerNumber(data.playerNumber);
        addDuelNotification('REVEAL_INK', t.duel.notificationLabels.revealInk, undefined, data.playerNumber);
      },
      onRevealedScryState: (data) => {
        // Opponent revealed their scry - show read-only modal
        setOpponentScryState(data);
      },
      onScryHidden: () => {
        // Opponent hid their scry - close the modal
        setOpponentScryState(null);
      },
      onPlayerReady: (data) => {
        // Track mulligan ready states for spectators
        if (data.playerNumber === 1) {
          setPlayer1MulliganReady(true);
          // Track mulligan count for spectators
          if (data.mulliganCount !== undefined) {
            setPlayer1MulliganCount(data.mulliganCount);
          }
        } else if (data.playerNumber === 2) {
          setPlayer2MulliganReady(true);
          // Track mulligan count for spectators
          if (data.mulliganCount !== undefined) {
            setPlayer2MulliganCount(data.mulliganCount);
          }
        }

        // Add mulligan history entry (always, even if 0 cards mulliganed)
        const player = data.playerNumber === 1 ? room?.host : room?.guest;
        if (player) {
          addHistoryEntry({
            id: `MULLIGAN-${Date.now()}-${data.playerNumber}`,
            roomId: room?.id || '',
            playerId: player.id,
            turn: 0,
            actionType: 'MULLIGAN',
            actionData: { count: data.mulliganCount ?? 0 },
            timestamp: String(Date.now()),
            player: {
              id: player.id,
              username: getPlayerDisplayName(player),
            },
          });
        }

        // Track when opponent is ready for mulligan (for players)
        if (data.playerNumber !== myPlayerNumber) {
          setOpponentMulliganReady(true);
          // If we're already ready, show countdown (use ref to get current value)
          if (myMulliganReadyRef.current) {
            setShowMulliganCountdown(true);
          }
        }
      },
      onRoomStatusChanged: (status) => {
        // Reset mulligan ready states when a new game is being set up, not when game starts
        // This prevents the modal from flashing when transitioning from mulligan to playing
        if (status === 'WAITING') {
          setMyMulliganReady(false);
          setOpponentMulliganReady(false);
          setShowMulliganCountdown(false);
          // Reset spectator mulligan states
          setPlayer1MulliganReady(false);
          setPlayer2MulliganReady(false);
          setPlayer1MulliganCount(undefined);
          setPlayer2MulliganCount(undefined);
        }
      },
      onPlayerConnectionStatus: (data) => {
        setPlayerConnectionStatus(prev => ({
          ...prev,
          player1Connected: data.playerNumber === 1 ? data.isConnected : prev.player1Connected,
          player2Connected: data.playerNumber === 2 ? data.isConnected : prev.player2Connected,
        }));
      },
      onSpectatorJoined: (data) => {
        addSpectator(data.spectator);
      },
      onSpectatorLeft: (data) => {
        removeSpectator(data.spectatorId);
      },
      onRematchCreated: (data) => {
        if (data.initiatorId === user?.id) {
          // I initiated the rematch → navigate to new room
          navigate(`/duel/${data.newRoomId}`);
        } else {
          // The other player initiated → show invitation modal
          setRematchInvite({ newRoomId: data.newRoomId, initiatorName: data.initiatorName });
        }
        setRematchPending(false);
      },
      onActionCardActive: (data) => {
        setActiveActionCard({
          card: data.card,
          ownerPlayerNumber: data.ownerPlayerNumber,
          playedAtTurn: data.playedAtTurn,
        });
      },
      onActionCardDismissed: () => {
        setActiveActionCard(null);
      },
      onRoomOptionsChanged: (data) => {
        updateRoomOptions(data);
      },
      onSearchDeckCards: (data) => {
        setSearchDeckCards(data.deck);
        setShowSearchDeck(true);
      },
      onError: (err) => {
        showToast(err.message || 'An error occurred', 'error');
      },
    },
  });

  // Chat hook
  const chat = useDuelChat({
    roomId: room?.id || '',
    isSpectator,
    onError: (error) => showToast(error, 'error'),
  });

  // Fetch initial state
  useEffect(() => {
    if (room?.id) {
      fetchGameState();
      chat.fetchMessages();
    }
  }, [room?.id]);

  // Track previous opponent hand count to detect changes
  const prevOpponentHandCountRef = useRef<number | null>(null);

  // Clear revealed hand cards when opponent's hand count changes
  // The revealed cards are a snapshot - when hand changes, reset to hidden
  useEffect(() => {
    if (opponentState && 'handCount' in opponentState) {
      const currentHandCount = opponentState.handCount;

      // Only reset if hand count actually changed (not on every state sync)
      if (prevOpponentHandCountRef.current !== null &&
          prevOpponentHandCountRef.current !== currentHandCount &&
          opponentRevealedHandCards.length > 0) {
        setOpponentRevealedHandCards([]);
      }

      prevOpponentHandCountRef.current = currentHandCount;
    }
  }, [opponentState, opponentRevealedHandCards.length]);

  // Track previous player 2 hand count for spectators
  const prevPlayer2HandCountRef = useRef<number | null>(null);

  // Clear player 2's revealed hand cards when their hand count changes (spectator mode)
  useEffect(() => {
    if (isSpectator && gameState && 'player2State' in gameState) {
      const player2State = (gameState as SpectatorGameState).player2State;
      const currentHandCount = player2State && 'handCount' in player2State
        ? player2State.handCount
        : player2State?.hand?.length ?? 0;

      if (prevPlayer2HandCountRef.current !== null &&
          prevPlayer2HandCountRef.current !== currentHandCount &&
          player2RevealedHandCards.length > 0) {
        setPlayer2RevealedHandCards([]);
      }

      prevPlayer2HandCountRef.current = currentHandCount;
    }
  }, [isSpectator, gameState, player2RevealedHandCards.length]);

  // Track previous player 1 hand count for spectators
  const prevPlayer1HandCountRef = useRef<number | null>(null);

  // Clear player 1's revealed hand cards when their hand count changes (spectator mode)
  // Note: For spectators, player 1's revealed cards are stored in opponentRevealedHandCards
  useEffect(() => {
    if (isSpectator && gameState && 'player1State' in gameState) {
      const player1State = (gameState as SpectatorGameState).player1State;
      const currentHandCount = player1State && 'handCount' in player1State
        ? player1State.handCount
        : player1State?.hand?.length ?? 0;

      if (prevPlayer1HandCountRef.current !== null &&
          prevPlayer1HandCountRef.current !== currentHandCount &&
          opponentRevealedHandCards.length > 0) {
        setOpponentRevealedHandCards([]);
      }

      prevPlayer1HandCountRef.current = currentHandCount;
    }
  }, [isSpectator, gameState, opponentRevealedHandCards.length]);

  // Handle mulligan
  const handleMulligan = useCallback(async (decision: 'keep_all' | 'mulligan_all' | 'mulligan_partial', cardIds?: string[]) => {
    try {
      // Check if opponent is already ready BEFORE calling finishMulligan
      // This prevents the modal from flashing when the phase changes
      const opponentWasReady = opponentMulliganReady;

      // Calculate mulligan count for spectator display
      let mulliganCount = 0;
      if (decision === 'mulligan_all') {
        mulliganCount = 7; // Full mulligan
      } else if (decision === 'mulligan_partial' && cardIds) {
        mulliganCount = cardIds.length;
      }
      // 'keep_all' = 0 cards mulliganed

      if (decision !== 'keep_all') {
        await processMulligan({
          type: decision,
          cardInstanceIds: cardIds,
        });
      }

      // If opponent is already ready, show countdown immediately to prevent modal flash
      if (opponentWasReady) {
        setShowMulliganCountdown(true);
      }

      // Finish mulligan for this player, passing mulligan count for spectators
      const result = await finishMulligan(mulliganCount);
      setMyMulliganReady(true);

      // If both players are ready (and we didn't set it above), show countdown
      if (result.bothReady && !opponentWasReady) {
        setShowMulliganCountdown(true);
      }
    } catch {
      // Error handled by hook
    }
  }, [processMulligan, finishMulligan, opponentMulliganReady]);

  // Add notification to the duel notification bar
  const addDuelNotification = useCallback((
    actionType: string,
    label: string,
    imageUrl?: string,
    playerNumber?: 1 | 2,
    replaceActionType?: string,
    scryDestinations?: { toHand: number; toTop: number; toBottom: number; toInk: number; toDiscard: number; shuffled?: number },
    isSelfTarget?: boolean,
    turn?: number
  ) => {
    // Get player name - always show for all users
    const playerName = playerNumber
      ? (playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest))
      : undefined;

    const notification: DuelNotification = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      actionType,
      label,
      imageUrl,
      playerNumber,
      playerName,
      timestamp: Date.now(),
      turn,
      scryDestinations,
      isSelfTarget,
    };
    setDuelNotifications(prev => {
      // If replaceActionType is provided, replace the most recent notification of that type from same player
      if (replaceActionType && playerNumber) {
        const existingIndex = prev.findIndex(n => n.actionType === replaceActionType && n.playerNumber === playerNumber);
        if (existingIndex !== -1) {
          const newNotifications = [...prev];
          newNotifications[existingIndex] = notification;
          return newNotifications;
        }
      }
      return [notification, ...prev].slice(0, 30);
    });
  }, [room]);

  // Handle draw card with animation
  const handleDrawCard = useCallback(async () => {
    try {
      const result = await drawCard();
      if (result?.card) {
        // Set newly drawn card to trigger animation
        setNewlyDrawnCardId(result.card.instanceId);
        // Clear the animation after 1 second
        setTimeout(() => setNewlyDrawnCardId(null), 1000);

        // Add draw notification with aggregation
        const playerName = myPlayerNumber === 1
          ? getPlayerDisplayName(room?.host)
          : getPlayerDisplayName(room?.guest);

        setDuelNotifications(prev => {
          const lastNotif = prev[0];
          const lastNotifPlayer = lastNotif?.id?.startsWith('draw-') ? parseInt(lastNotif.id.split('-')[1], 10) : null;

          if (lastNotif?.actionType === 'DRAW_CARD' && lastNotifPlayer === myPlayerNumber) {
            const currentCount = parseInt(lastNotif.label, 10) || 1;
            const newCount = currentCount + 1;

            const updatedNotif = {
              ...lastNotif,
              label: `${newCount}`,
              timestamp: Date.now(),
            };
            return [updatedNotif, ...prev.slice(1)].slice(0, 30);
          }

          const notification: DuelNotification = {
            id: `draw-${myPlayerNumber}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            actionType: 'DRAW_CARD',
            label: '1',
            playerNumber: myPlayerNumber ?? undefined,
            playerName,
            timestamp: Date.now(),
          };
          return [notification, ...prev].slice(0, 30);
        });
      }
    } catch {
      // Error handled by hook
    }
  }, [drawCard, myPlayerNumber, room]);

  // Handle card actions
  const handlePlayCard = useCallback(async (card: CardInGame) => {
    try {
      await playCard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [playCard]);

  const handleInkCard = useCallback(async (card: CardInGame, reveal = true) => {
    try {
      await inkCard('hand', card.instanceId, reveal);
    } catch {
      // Error handled by hook
    }
  }, [inkCard]);

  const handleTapCard = useCallback(async (card: CardInGame) => {
    try {
      await tapCard(card.instanceId, !card.isTapped);
    } catch {
      // Error handled by hook
    }
  }, [tapCard]);

  const handleDiscardCard = useCallback(async (card: CardInGame) => {
    try {
      await discardCard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [discardCard]);

  const handleRevealCard = useCallback(async (card: CardInGame) => {
    try {
      await revealHandCard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [revealHandCard]);

  const handleRevealFullHand = useCallback(async () => {
    try {
      await revealFullHand();
      addDuelNotification('REVEAL_HAND', t.duel.notificationLabels.revealHand, undefined, myPlayerNumber ?? undefined);
    } catch {
      // Error handled by hook
    }
  }, [revealFullHand, addDuelNotification, t.duel.notificationLabels.revealHand, myPlayerNumber]);

  // Handle scry complete with ink tracking
  const handleCompleteScry = useCallback(async (remainingCardsAction?: 'top' | 'bottom' | 'shuffle') => {
    // Track scry summary before completing
    const viewedCount = localScryState?.viewedCards?.length || 0;
    const toHandCount = localScryState?.toHand?.length || 0;
    let toTopCount = localScryState?.toTop?.length || 0;
    let toBottomCount = localScryState?.toBottom?.length || 0;
    const toInkCount = localScryState?.toInk?.length || 0;
    const toDiscardCount = localScryState?.toDiscard?.length || 0;
    let shuffledCount = 0;

    // Account for remaining cards based on action
    if (viewedCount > 0 && remainingCardsAction) {
      if (remainingCardsAction === 'top') {
        toTopCount += viewedCount;
      } else if (remainingCardsAction === 'bottom') {
        toBottomCount += viewedCount;
      } else if (remainingCardsAction === 'shuffle') {
        shuffledCount = viewedCount;
      }
    }

    try {
      await completeScry(remainingCardsAction);
      // Update ink counter after successful scry
      if (toInkCount > 0) {
        setMyInkedThisTurn(prev => prev + toInkCount);
      }
      // Add notification with scry destinations (replaces SCRY notification)
      addDuelNotification('SCRY_COMPLETE', '', undefined, myPlayerNumber ?? undefined, 'SCRY', {
        toHand: toHandCount,
        toTop: toTopCount,
        toBottom: toBottomCount,
        toInk: toInkCount,
        toDiscard: toDiscardCount,
        shuffled: shuffledCount,
      });
      // Add to history with scry summary
      const myPlayer = myPlayerNumber === 1 ? room?.host : room?.guest;
      if (myPlayer) {
        addHistoryEntry({
          id: `SCRY_COMPLETE-${Date.now()}-${Math.random()}`,
          roomId: room?.id || '',
          playerId: myPlayer.id,
          turn: gameState?.currentTurn || 1,
          actionType: 'SCRY_COMPLETE',
          actionData: {
            toHand: toHandCount,
            toTop: toTopCount,
            toBottom: toBottomCount,
            toInk: toInkCount,
            toDiscard: toDiscardCount,
            shuffled: shuffledCount,
          },
          timestamp: new Date().toISOString(),
          player: {
            id: myPlayer.id,
            username: getPlayerDisplayName(myPlayer),
          },
        });
      }
    } catch {
      // Error handled by hook
    }
  }, [completeScry, localScryState, myPlayerNumber, room, gameState, addHistoryEntry, addDuelNotification]);

  const handleChooseOpponentHandCards = useCallback(async (cardIndices: number[]) => {
    try {
      await chooseOpponentHandCards(cardIndices);
      addDuelNotification('CHOOSE_HAND', `${t.duel.notificationLabels.chooseHand} (${cardIndices.length})`, undefined, myPlayerNumber ?? undefined);
    } catch {
      // Error handled by hook
    }
  }, [chooseOpponentHandCards, addDuelNotification, t.duel.notificationLabels.chooseHand, myPlayerNumber]);

  const handleChooseOpponentBoardCards = useCallback(async (cardInstanceIds: string[]) => {
    try {
      await chooseOpponentBoardCards(cardInstanceIds);
      // Notification is handled by onBoardCardsChosen socket event
    } catch {
      // Error handled by hook
    }
  }, [chooseOpponentBoardCards]);

  const handleChooseOwnBoardCards = useCallback(async (cardInstanceIds: string[]) => {
    try {
      await chooseOwnBoardCards(cardInstanceIds);
      // Notification is handled by onBoardCardsChosen socket event
    } catch {
      // Error handled by hook
    }
  }, [chooseOwnBoardCards]);

  const handleMoveToDiscard = useCallback(async (card: CardInGame) => {
    try {
      await moveToDiscard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveToDiscard]);

  const handleMoveToInk = useCallback(async (card: CardInGame) => {
    try {
      await inkCard('board', card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [inkCard]);

  const handleReturnToHand = useCallback(async (card: CardInGame) => {
    try {
      await returnToHand(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [returnToHand]);

  const handleMoveToDeck = useCallback(async (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      await moveToDeck(card.instanceId, position);
    } catch {
      // Error handled by hook
    }
  }, [moveToDeck]);

  const handleMoveFromHandToDeck = useCallback(async (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      await moveFromHandToDeck(card.instanceId, position);
    } catch {
      // Error handled by hook
    }
  }, [moveFromHandToDeck]);

  // Handlers for moving cards from discard
  const handleMoveFromDiscardToHand = useCallback(async (card: CardInGame) => {
    try {
      await moveFromDiscardToHand(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromDiscardToHand]);

  const handleMoveFromDiscardToInk = useCallback(async (card: CardInGame) => {
    try {
      await moveFromDiscardToInk(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromDiscardToInk]);

  const handleMoveFromDiscardToDeck = useCallback(async (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      await moveFromDiscardToDeck(card.instanceId, position);
    } catch {
      // Error handled by hook
    }
  }, [moveFromDiscardToDeck]);

  const handleMoveFromDiscardToBoard = useCallback(async (card: CardInGame) => {
    try {
      await moveFromDiscardToBoard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromDiscardToBoard]);

  // Handlers for moving cards from ink
  const handleMoveFromInkToHand = useCallback(async (card: CardInGame) => {
    try {
      await moveFromInkToHand(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromInkToHand]);

  const handleMoveFromInkToDiscard = useCallback(async (card: CardInGame) => {
    try {
      await moveFromInkToDiscard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromInkToDiscard]);

  const handleMoveFromInkToBoard = useCallback(async (card: CardInGame) => {
    try {
      await moveFromInkToBoard(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveFromInkToBoard]);

  const handleMoveFromInkToDeck = useCallback(async (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      await moveFromInkToDeck(card.instanceId, position);
    } catch {
      // Error handled by hook
    }
  }, [moveFromInkToDeck]);

  // Boost (stacked cards) handlers
  const handleBoostFromDeck = useCallback(async (targetCard: CardInGame) => {
    try {
      await boostFromDeck(targetCard.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [boostFromDeck]);

  const handleBoostFromHand = useCallback((targetCard: CardInGame) => {
    // Open modal to select card from hand
    setBoostFromHandTargetCard(targetCard);
  }, []);

  const handleConfirmBoostFromHand = useCallback(async (cardFromHand: CardInGame) => {
    if (!boostFromHandTargetCard) return;
    try {
      await boostFromHand(cardFromHand.instanceId, boostFromHandTargetCard.instanceId);
      setBoostFromHandTargetCard(null);
    } catch {
      // Error handled by hook
    }
  }, [boostFromHand, boostFromHandTargetCard]);

  const handleBoostFromDiscard = useCallback((targetCard: CardInGame) => {
    // Open modal to select card from discard
    setBoostFromDiscardTargetCard(targetCard);
  }, []);

  const handleConfirmBoostFromDiscard = useCallback(async (cardFromDiscard: CardInGame) => {
    if (!boostFromDiscardTargetCard) return;
    try {
      await boostFromDiscard(cardFromDiscard.instanceId, boostFromDiscardTargetCard.instanceId);
      setBoostFromDiscardTargetCard(null);
    } catch {
      // Error handled by hook
    }
  }, [boostFromDiscard, boostFromDiscardTargetCard]);

  const handleBoostFromBoard = useCallback((targetCard: CardInGame) => {
    // Open modal to select card from board
    setBoostFromBoardTargetCard(targetCard);
  }, []);

  const handleConfirmBoostFromBoard = useCallback(async (cardFromBoard: CardInGame) => {
    if (!boostFromBoardTargetCard) return;
    try {
      await boostFromBoard(cardFromBoard.instanceId, boostFromBoardTargetCard.instanceId);
      setBoostFromBoardTargetCard(null);
    } catch {
      // Error handled by hook
    }
  }, [boostFromBoard, boostFromBoardTargetCard]);

  const handleAlter = useCallback((targetCard: CardInGame) => {
    // Open modal to select card from hand to play on top
    setAlterTargetCard(targetCard);
  }, []);

  const handleConfirmAlter = useCallback(async (cardFromHand: CardInGame) => {
    if (!alterTargetCard) return;
    try {
      await alterFromHand(cardFromHand.instanceId, alterTargetCard.instanceId);
      setAlterTargetCard(null);
    } catch {
      // Error handled by hook
    }
  }, [alterFromHand, alterTargetCard]);

  const handleViewStackedCards = useCallback((card: CardInGame) => {
    setStackedCardsModalCard(card);
    setStackedCardsModalIsOpponent(false);
  }, []);

  const handleViewOpponentStackedCards = useCallback((card: CardInGame) => {
    setStackedCardsModalCard(card);
    setStackedCardsModalIsOpponent(true);
  }, []);

  // Get updated parent card from current board state (for stacked cards modal)
  const updatedStackedCardsModalCard = useMemo(() => {
    if (!stackedCardsModalCard) return null;

    if (stackedCardsModalIsOpponent) {
      // For opponent cards, look in opponent's board
      const opponentBoard = opponentState?.board || [];
      const updated = opponentBoard.find(c => c.instanceId === stackedCardsModalCard.instanceId);
      if (!updated) return null;
      return updated;
    } else {
      // For my cards, look in my board
      if (!myState) return null;
      const updated = myState.board.find(c => c.instanceId === stackedCardsModalCard.instanceId);
      if (!updated) return null;
      return updated;
    }
  }, [stackedCardsModalCard, stackedCardsModalIsOpponent, myState, opponentState]);

  const handleRevealStackedCard = useCallback(async (stackedInstanceId: string) => {
    if (!updatedStackedCardsModalCard) return;
    try {
      await revealStackedCard(updatedStackedCardsModalCard.instanceId, stackedInstanceId);
    } catch {
      // Error handled by hook
    }
  }, [revealStackedCard, updatedStackedCardsModalCard]);

  const handleMoveStackedCard = useCallback(async (
    stackedInstanceId: string,
    destination: 'hand' | 'discard' | 'deck' | 'board' | 'ink',
    deckPosition?: 'top' | 'bottom' | 'shuffle'
  ) => {
    if (!updatedStackedCardsModalCard) return;
    try {
      await moveStackedCard(updatedStackedCardsModalCard.instanceId, stackedInstanceId, destination, deckPosition);
    } catch {
      // Error handled by hook
    }
  }, [moveStackedCard, updatedStackedCardsModalCard]);

  const handleAddMarker = useCallback(async (type: 'damage' | 'color', value: number | string) => {
    if (selectedCardsForMarker.length === 0) return;
    try {
      if (editDamageMode && type === 'damage') {
        // Edit mode: use modifyDamage to set new value (shows delta in history)
        const card = selectedCardsForMarker[0];
        await modifyDamage(card.instanceId, typeof value === 'number' ? value : 0);
      } else {
        // Add marker to all selected cards
        for (const card of selectedCardsForMarker) {
          await addMarker(card.instanceId, type, value);
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
      setShowMarkerModal(false);
      setSelectedCardsForMarker([]);
      setEditDamageMode(false);
      setInitialDamageValue(undefined);
    } catch {
      // Error handled by hook
    }
  }, [addMarker, modifyDamage, selectedCardsForMarker, editDamageMode]);

  const handleRemoveMarker = useCallback(async (card: CardInGame, markerId: string) => {
    try {
      await removeMarker(card.instanceId, markerId);
    } catch {
      // Error handled by hook
    }
  }, [removeMarker]);

  const handleMoveToLocation = useCallback(async (card: CardInGame, locationCard: CardInGame) => {
    try {
      await moveToLocation(card.instanceId, locationCard.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [moveToLocation]);

  const handleLeaveLocation = useCallback(async (card: CardInGame) => {
    try {
      await leaveLocation(card.instanceId);
    } catch {
      // Error handled by hook
    }
  }, [leaveLocation]);

  const handleOpenMarkerModal = useCallback((card: CardInGame, additionalCards?: CardInGame[]) => {
    if (additionalCards && additionalCards.length > 0) {
      setSelectedCardsForMarker(additionalCards);
    } else {
      setSelectedCardsForMarker([card]);
    }
    setEditDamageMode(false);
    setInitialDamageValue(undefined);
    setShowMarkerModal(true);
  }, []);

  const handleOpenEditDamageModal = useCallback((card: CardInGame) => {
    // Calculate total damage on the card
    const totalDamage = card.markers?.filter(m => m.type === 'damage').reduce((sum, m) => sum + (typeof m.value === 'number' ? m.value : 0), 0) || 0;
    setSelectedCardsForMarker([card]);
    setEditDamageMode(true);
    setInitialDamageValue(totalDamage);
    setShowMarkerModal(true);
  }, []);

  // Handle rematch request
  const handleRematch = useCallback(async () => {
    if (!room?.id) return;
    setRematchPending(true);
    try {
      await duelService.createRematch(room.id);
      // Navigation will happen via the WebSocket event
    } catch {
      showToast(t.duel.notifications.errorOccurred, 'error');
      setRematchPending(false);
    }
  }, [room?.id, showToast, t.duel.notifications.errorOccurred]);

  // Handle victory response
  const handleVictoryResponse = useCallback(async (confirm: boolean) => {
    try {
      await respondToVictoryClaim(confirm);
      setShowVictoryModal(false);
    } catch {
      // Error handled by hook
    }
  }, [respondToVictoryClaim]);

  // Handle draw response
  const handleDrawResponse = useCallback(async (confirm: boolean) => {
    try {
      await respondToDrawClaim(confirm);
      setShowDrawModal(false);
    } catch {
      // Error handled by hook
    }
  }, [respondToDrawClaim]);

  // Determine game phase
  const phase = useMemo(() => {
    if (!gameState) return null;
    return gameState.phase;
  }, [gameState]);

  // Auto-draw starting hand in classic mode when phase is 'starting'
  const [hasDrawnStartingHand, setHasDrawnStartingHand] = useState(false);
  useEffect(() => {
    if (phase === 'starting' && myState && room && !hasDrawnStartingHand && !isSpectator) {
      setHasDrawnStartingHand(true);
      // Refresh random playmat at game start
      refreshRandomPlaymat();
      drawStartingHand('classic').catch(() => {
        // Error handled by hook
        setHasDrawnStartingHand(false); // Allow retry on error
      });
    }
  }, [phase, myState, room, hasDrawnStartingHand, isSpectator, drawStartingHand, refreshRandomPlaymat]);

  // Recovery mechanism: if hand is drawn but phase is still 'starting', refresh state
  // This handles the race condition where both players draw simultaneously
  useEffect(() => {
    if (!isSpectator && myState?.hand?.length === 7 && phase === 'starting') {
      const recoveryTimer = setTimeout(() => {
        fetchGameState();
      }, 1000);
      return () => clearTimeout(recoveryTimer);
    }
  }, [phase, myState?.hand?.length, isSpectator, fetchGameState]);

  // Send playmat to server when connected as a player
  useEffect(() => {
    // Only send playmat if we have gameState (to know if we're a spectator or not)
    // and we're confirmed to be a player (not spectator)
    if (isConnected && gameState && !isSpectator && currentPlaymatUrl !== undefined) {
      updatePlaymat(currentPlaymatUrl);
    }
  }, [isConnected, gameState, isSpectator, currentPlaymatUrl, updatePlaymat]);

  // Capture original mulligan hand card IDs when entering mulligan phase
  useEffect(() => {
    if (phase === 'mulligan' && myState?.hand && !originalMulliganCardIds) {
      setOriginalMulliganCardIds(new Set(myState.hand.map(c => c.instanceId)));
    }
  }, [phase, myState?.hand, originalMulliganCardIds]);

  // Capture original mulligan cards/counts for spectators
  useEffect(() => {
    if (isSpectator && phase === 'mulligan' && gameState && 'player1State' in gameState) {
      const spectatorGameState = gameState as SpectatorGameState;
      const player1State = spectatorGameState.player1State;
      const player2State = spectatorGameState.player2State;

      // Check if hands are visible (PlayerState has 'hand', OpponentState has 'handCount')
      const player1Hand = 'hand' in player1State ? (player1State as any).hand : null;
      const player2Hand = 'hand' in player2State ? (player2State as any).hand : null;

      // For visible hands: capture card IDs
      if (player1Hand && !player1OriginalMulliganCardIds) {
        setPlayer1OriginalMulliganCardIds(new Set(player1Hand.map((c: CardInGame) => c.instanceId)));
      }
      if (player2Hand && !player2OriginalMulliganCardIds) {
        setPlayer2OriginalMulliganCardIds(new Set(player2Hand.map((c: CardInGame) => c.instanceId)));
      }

      // For hidden hands: capture hand counts
      if (!player1Hand && 'handCount' in player1State && player1OriginalHandCount === null) {
        setPlayer1OriginalHandCount((player1State as any).handCount);
      }
      if (!player2Hand && 'handCount' in player2State && player2OriginalHandCount === null) {
        setPlayer2OriginalHandCount((player2State as any).handCount);
      }
    }
  }, [isSpectator, phase, gameState, player1OriginalMulliganCardIds, player2OriginalMulliganCardIds, player1OriginalHandCount, player2OriginalHandCount]);

  // Handle game start (countdown finished)
  const handleGameStart = useCallback(() => {
    setShowMulliganCountdown(false);
    // Reset mulligan-related states after the game starts
    setOriginalMulliganCardIds(null);
    setMyMulliganReady(false);
    setOpponentMulliganReady(false);
    // Reset spectator mulligan states
    setPlayer1MulliganReady(false);
    setPlayer2MulliganReady(false);
    setPlayer1OriginalMulliganCardIds(null);
    setPlayer2OriginalMulliganCardIds(null);
    setPlayer1OriginalHandCount(null);
    setPlayer2OriginalHandCount(null);
  }, []);

  // Keyboard shortcuts handler
  const handleShortcutAction = useCallback((action: DuelShortcutAction) => {
    // Panel toggles work for everyone (including spectators)
    if (action === 'toggleChat') {
      setShowChat(prev => {
        if (!prev) {
          setShowHistory(false);
          setShowProbabilities(false);
        }
        return !prev;
      });
      return;
    }
    if (action === 'toggleHistory') {
      setShowHistory(prev => {
        if (!prev) {
          setShowChat(false);
          setShowProbabilities(false);
        }
        return !prev;
      });
      return;
    }
    if (action === 'toggleProbabilities') {
      // Only allow if training mode is enabled and user is not a spectator
      if (!room?.trainingMode || isSpectator) return;
      setShowProbabilities(prev => {
        if (!prev) {
          setShowChat(false);
          setShowHistory(false);
        }
        return !prev;
      });
      return;
    }

    // Ignore if spectator or no state
    if (isSpectator || !myState) return;
    // Ignore if in mulligan, scry modal, or shortcuts modal
    if (phase === 'mulligan' || localScryState?.isActive || showShortcutsModal) return;

    switch (action) {
      case 'tapInk': {
        const untappedInk = myState.inkZone.find(c => !c.isTapped);
        if (untappedInk) handleTapCard(untappedInk);
        break;
      }
      case 'untapInk': {
        const tappedInk = myState.inkZone.find(c => c.isTapped);
        if (tappedInk) handleTapCard(tappedInk);
        break;
      }
      case 'drawCard':
        if (myState.deck.length > 0) handleDrawCard();
        break;
      case 'endTurn':
        if (isMyTurn) nextTurn();
        break;
      case 'increaseLore':
        updateLore(1);
        break;
      case 'decreaseLore':
        if (myState.lore > 0) updateLore(-1);
        break;
      case 'inkFromDeck':
        if (myState.deck.length > 0) inkCard('deck');
        break;
      case 'revealTop':
        if (myState.deck.length > 0) revealTopCard();
        break;
      case 'shuffleDeck':
        shuffleDeck();
        break;
      case 'scry1':
      case 'scry2':
      case 'scry3':
      case 'scry4':
      case 'scry5':
      case 'scry6':
      case 'scry7':
      case 'scry8':
      case 'scry9': {
        const count = parseInt(action.replace('scry', ''));
        if (myState.deck.length >= count) startScry(count);
        break;
      }
    }
  }, [isSpectator, myState, phase, localScryState?.isActive, showShortcutsModal, isMyTurn, handleTapCard, handleDrawCard, nextTurn, updateLore, inkCard, revealTopCard, shuffleDeck, startScry]);

  // Keyboard shortcuts hook
  const {
    shortcuts,
    updateShortcut,
    resetToDefaults,
  } = useDuelKeyboardShortcuts({
    enabled: (isSpectator || (!!myState && phase !== 'mulligan' && !handCardSelected)) && !localScryState?.isActive && !showShortcutsModal,
    onAction: handleShortcutAction,
  });

  // Loading state
  if (isLoading || !room) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  // Game ended state
  if (gameEnded && winner) {
    const isDraw = winner.reason === 'draw';
    const isWinner = !isDraw && winner.id === user?.id;
    const matchComplete = matchInfo?.matchComplete ?? true;
    const matchScore = matchInfo?.matchScore;
    const isBO = room?.matchFormat === 'BO3' || room?.matchFormat === 'BO5';

    // Determine winner name for spectators
    const winnerName = (() => {
      if (isDraw || !winner.id) return null;
      if (room?.host?.id === winner.id) {
        return getPlayerDisplayName(room.host);
      }
      if (room?.guest?.id === winner.id) {
        return getPlayerDisplayName(room.guest);
      }
      return null;
    })();

    // Get player names for score display
    const player1Name = room?.host ? getPlayerDisplayName(room.host) : 'Player 1';
    const player2Name = room?.guest ? getPlayerDisplayName(room.guest) : 'Player 2';

    // Determine display for spectators vs players
    const getTitle = () => {
      if (isDraw) return t.duel.gameEnd.draw;
      if (isSpectator) {
        return winnerName ? t.duel.gameEnd.winnerIs.replace('{{player}}', winnerName) : t.duel.gameEnd.victory;
      }
      return isWinner ? t.duel.gameEnd.victory : t.duel.gameEnd.defeat;
    };

    const getEmoji = () => {
      if (isDraw) return '🤝';
      if (isSpectator) return '🏆';
      return isWinner ? '🎉' : '😔';
    };

    const getTitleColor = () => {
      if (isDraw) return 'text-yellow-400';
      if (isSpectator) return 'text-purple-400';
      return isWinner ? 'text-green-400' : 'text-red-400';
    };

    const getEmojiColor = () => {
      if (isDraw) return 'text-yellow-500';
      if (isSpectator) return 'text-purple-500';
      return isWinner ? 'text-green-500' : 'text-red-500';
    };

    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <SEO title="Game Over" description="Duel completed" path={`/duel/${roomId}/game`} />
        {isWinner && <Confetti />}
        <div className="text-center">
          <div className={`text-6xl mb-4 ${getEmojiColor()}`}>
            {getEmoji()}
          </div>
          <h1 className={`text-4xl font-bold mb-4 ${getTitleColor()}`}>
            {getTitle()}
          </h1>
          <p className="text-gray-400 mb-4">
            {winner.reason === 'surrender' ? t.duel.gameEnd.surrenderReason : isDraw ? t.duel.gameEnd.drawReason : t.duel.gameEnd.completedReason}
          </p>

          {/* Match score for BO3/BO5 */}
          {isBO && matchScore && (
            <div className="mb-8 bg-gray-800 rounded-lg p-4 inline-block">
              <p className="text-sm text-gray-400 mb-2">{t.duel.gameEnd.matchScore}</p>
              <div className="flex items-center gap-4 text-lg">
                <span className={`font-semibold ${matchScore.player1Wins > matchScore.player2Wins ? 'text-green-400' : 'text-white'}`}>
                  {player1Name}
                </span>
                <span className="text-2xl font-bold text-white">
                  {matchScore.player1Wins} - {matchScore.player2Wins}
                </span>
                <span className={`font-semibold ${matchScore.player2Wins > matchScore.player1Wins ? 'text-green-400' : 'text-white'}`}>
                  {player2Name}
                </span>
              </div>
              {matchScore.draws > 0 && (
                <p className="text-sm text-gray-500 mt-1">
                  ({matchScore.draws} {matchScore.draws === 1 ? t.duel.gameEnd.draw : t.duel.gameEnd.draws})
                </p>
              )}
            </div>
          )}

          {!isBO && <div className="mb-4" />}

          {/* Game notes input for players (not spectators) with tracking enabled */}
          {!isSpectator && (myPlayerNumber === 1 ? room?.hostTrackingSessionId : room?.guestTrackingSessionId) && (
            <div className="mb-6 max-w-md mx-auto">
              <label className="block text-sm text-gray-400 mb-2 text-left">
                {t.duel.gameEnd.addNotes || 'Add notes about this game (optional)'}
              </label>
              <textarea
                value={gameNotes}
                onChange={(e) => {
                  setGameNotes(e.target.value);
                  setNotesSaved(false);
                }}
                placeholder={t.duel.gameEnd.notesPlaceholder || 'What happened? Any key moments?'}
                maxLength={500}
                rows={3}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 text-sm resize-none focus:outline-none focus:border-purple-500"
                disabled={isSavingNotes}
              />
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-gray-500">{gameNotes.length}/500</span>
                {gameNotes.trim() && (
                  <button
                    onClick={async () => {
                      if (!roomId || !room?.currentGameNumber) return;
                      setIsSavingNotes(true);
                      try {
                        await duelService.updateTrackingNotes(roomId, room.currentGameNumber, gameNotes);
                        setNotesSaved(true);
                        showToast(t.duel.gameEnd.saveNotes || 'Notes saved', 'success');
                      } catch {
                        showToast(t.duel.notifications?.errorOccurred || 'Error saving notes', 'error');
                      } finally {
                        setIsSavingNotes(false);
                      }
                    }}
                    disabled={isSavingNotes || notesSaved}
                    className={`px-3 py-1 text-sm rounded-lg transition-colors flex items-center gap-1 ${
                      notesSaved
                        ? 'bg-green-600/20 text-green-400'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    } disabled:opacity-50`}
                  >
                    {isSavingNotes ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : notesSaved ? (
                      '✓'
                    ) : null}
                    {notesSaved ? 'Saved' : (t.duel.gameEnd.saveNotes || 'Save notes')}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => {
                if (matchComplete) {
                  // Invalidate lobby cache before navigating
                  queryClient.invalidateQueries({ queryKey: ['duel-room-history'] });
                  queryClient.invalidateQueries({ queryKey: ['duel-active-rooms'] });
                  navigate('/duel');
                } else {
                  navigate(`/duel/${roomId}`);
                }
              }}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              {matchComplete ? t.duel.gameEnd.backToLobby : t.duel.gameEnd.nextGame}
            </button>
            {matchComplete && !isSpectator && (
              <button
                onClick={handleRematch}
                disabled={rematchPending}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                <RefreshCw className={`w-5 h-5 ${rematchPending ? 'animate-spin' : ''}`} />
                {t.duel.gameEnd.rematch}
              </button>
            )}
          </div>
        </div>

        {/* Rematch invitation modal (for players and spectators) */}
        {rematchInvite && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-xl p-6 max-w-sm text-center">
              <RefreshCw className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">
                {t.duel.gameEnd.rematchInvite}
              </h3>
              <p className="text-gray-300 mb-6">
                {isSpectator
                  ? t.duel.gameEnd.rematchStarted.replace('{{player}}', rematchInvite.initiatorName)
                  : t.duel.gameEnd.rematchInviteDesc.replace('{{player}}', rematchInvite.initiatorName)
                }
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setRematchInvite(null)}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  {isSpectator ? t.duel.gameEnd.stay : t.duel.gameEnd.decline}
                </button>
                <button
                  onClick={() => navigate(`/duel/${rematchInvite.newRoomId}`)}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  {isSpectator ? t.duel.gameEnd.watchRematch : t.duel.gameEnd.accept}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Drag & drop handlers for hand and board cards
  const handleDragStart = (event: DragStartEvent) => {
    // Check if dragging from hand
    const handCard = myState?.hand.find(c => c.instanceId === event.active.id);
    if (handCard) {
      const pointerEvent = event.activatorEvent as PointerEvent;
      if (pointerEvent) {
        setDragPointerPosition({ x: pointerEvent.clientX, y: pointerEvent.clientY });
      }
      setDraggedCard(handCard);
      setIsDraggingFromHand(true);
      return;
    }

    // Check if dragging from board
    const boardCard = myState?.board.find(c => c.instanceId === event.active.id);
    if (boardCard) {
      const pointerEvent = event.activatorEvent as PointerEvent;
      if (pointerEvent) {
        setDragPointerPosition({ x: pointerEvent.clientX, y: pointerEvent.clientY });
      }
      setDraggedBoardCard(boardCard);
      setIsDraggingFromBoard(true);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const actionId = event.over?.id as string;

    // Handle hand card drop
    if (draggedCard && actionId) {
      switch (actionId) {
        case 'play':
          handlePlayCard(draggedCard);
          break;
        case 'ink-revealed':
          handleInkCard(draggedCard, true);
          break;
        case 'ink-hidden':
          handleInkCard(draggedCard, false);
          break;
        case 'reveal':
          handleRevealCard(draggedCard);
          break;
        case 'discard':
          handleDiscardCard(draggedCard);
          break;
        case 'deck-top':
          handleMoveFromHandToDeck(draggedCard, 'top');
          break;
        case 'deck-bottom':
          handleMoveFromHandToDeck(draggedCard, 'bottom');
          break;
        case 'deck-shuffle':
          handleMoveFromHandToDeck(draggedCard, 'shuffle');
          break;
      }
    }

    // Handle board card drop
    if (draggedBoardCard && actionId) {
      switch (actionId) {
        case 'board-to-hand':
          handleReturnToHand(draggedBoardCard);
          break;
        case 'board-to-discard':
          handleMoveToDiscard(draggedBoardCard);
          break;
        case 'board-to-ink':
          handleMoveToInk(draggedBoardCard);
          break;
        case 'board-to-deck-top':
          handleMoveToDeck(draggedBoardCard, 'top');
          break;
        case 'board-to-deck-shuffle':
          handleMoveToDeck(draggedBoardCard, 'shuffle');
          break;
        case 'board-to-deck-bottom':
          handleMoveToDeck(draggedBoardCard, 'bottom');
          break;
      }
    }

    // Reset all drag states
    setDraggedCard(null);
    setDraggedBoardCard(null);
    setDragPointerPosition(null);
    setIsDraggingFromHand(false);
    setIsDraggingFromBoard(false);
  };

  // Wrap content with DndContext for drag & drop (non-touch devices only)
  const gameContent = (
    <div
      className="h-screen flex overflow-hidden"
      style={{ backgroundColor: '#0f172a' }}
    >
      <SEO title={`Duel - ${room?.code}`} description="Playing duel" path={`/duel/${roomId}/game`} />

      {/* Left Sidebar */}
      <DuelSidebar
        room={room}
        gameState={gameState}
        isConnected={isConnected}
        isMyTurn={isMyTurn}
        myPlayerNumber={myPlayerNumber}
        isExpanded={sidebarExpanded}
        onToggleExpanded={() => setSidebarExpanded(!sidebarExpanded)}
        onSurrender={surrender}
        onDeclareVictory={declareVictory}
        onDeclareDraw={declareDraw}
        onToggleChat={() => {
          if (showChat) {
            setShowChat(false);
          } else {
            setShowChat(true);
            setShowHistory(false);
            setShowProbabilities(false);
          }
        }}
        onToggleHistory={() => {
          if (showHistory) {
            setShowHistory(false);
          } else {
            setShowHistory(true);
            setShowChat(false);
            setShowProbabilities(false);
          }
        }}
        onToggleProbabilities={() => {
          if (showProbabilities) {
            setShowProbabilities(false);
          } else {
            setShowProbabilities(true);
            setShowChat(false);
            setShowHistory(false);
          }
        }}
        showProbabilitiesButton={!!room?.trainingMode && !isSpectator}
        onOpenShortcuts={() => setShowShortcutsModal(true)}
        onUpdateLore={updateLore}
        onRevealFullHand={handleRevealFullHand}
        shortcuts={shortcuts}
        playerConnectionStatus={playerConnectionStatus}
        myHandCount={isSpectator
          ? ('handCount' in ((gameState as SpectatorGameState)?.player2State || {}) ? ((gameState as SpectatorGameState).player2State as any).handCount : 0)
          : (myState?.hand?.length || 0)
        }
        opponentHandCount={isSpectator
          ? ('handCount' in ((gameState as SpectatorGameState)?.player1State || {}) ? ((gameState as SpectatorGameState).player1State as any).handCount : 0)
          : (opponentState?.handCount || 0)
        }
        myInkCount={isSpectator
          ? ((gameState as SpectatorGameState)?.player2State?.inkZone?.length || 0)
          : (myState?.inkZone?.length || 0)
        }
        myInkUntapped={isSpectator
          ? ((gameState as SpectatorGameState)?.player2State?.inkZone?.filter((c: any) => !c.isTapped)?.length || 0)
          : (myState?.inkZone?.filter(c => !c.isTapped)?.length || 0)
        }
        opponentInkCount={isSpectator
          ? ((gameState as SpectatorGameState)?.player1State?.inkZone?.length || 0)
          : (opponentState?.inkZone?.length || 0)
        }
        opponentInkUntapped={isSpectator
          ? ((gameState as SpectatorGameState)?.player1State?.inkZone?.filter((c: any) => !c.isTapped)?.length || 0)
          : (opponentState?.inkZone?.filter((c: any) => !c.isTapped)?.length || 0)
        }
        forceTouchMode={duelOptions.forceTouchMode}
        onToggleForceTouchMode={() => handleUpdateOptions({ ...duelOptions, forceTouchMode: !duelOptions.forceTouchMode })}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Main game area */}
        <main className="flex-1 flex overflow-hidden">
        {/* Game board */}
        <div className="flex-1 flex flex-col">
          {/* Opponent area (for spectators: Player 1) */}
          <DuelOpponentArea
            opponentState={isSpectator ? (gameState as SpectatorGameState)?.player1State : opponentState}
            isSpectator={isSpectator}
            spectatorState={isSpectator ? (gameState as SpectatorGameState) : undefined}
            playerLabel={isSpectator ? getPlayerDisplayName(room?.host) : undefined}
            onChooseHandCards={handleChooseOpponentHandCards}
            onChooseBoardCards={handleChooseOpponentBoardCards}
            chosenCardIndices={isSpectator ? player1ChosenHandCardIndices : undefined}
            chosenBoardCardIds={chosenBoardCardIds}
            selfTargetedBoardCardIds={isSpectator ? player1SelfTargetedBoardCardIds : opponentSelfTargetedBoardCardIds}
            revealedHandCards={opponentRevealedHandCards}
            opponentJustDrew={opponentJustDrew}
            onViewStackedCards={handleViewOpponentStackedCards}
            showLoreOnCards={duelOptions.showLoreOnCards}
            croppedCards={duelOptions.croppedCards}
            quickTargetModifier={duelOptions.quickTargetModifier}
            multiSelectModifier={duelOptions.multiSelectModifier}
            isDraggingFromHand={isDraggingFromHand}
            teamLogoUrl={getTeamLogoFullUrl(isSpectator ? room?.host?.team?.logoUrl : (myPlayerNumber === 1 ? room?.guest?.team?.logoUrl : room?.host?.team?.logoUrl))}
            playmatUrl={isSpectator ? playmats.player1 : (myPlayerNumber === 1 ? playmats.player2 : playmats.player1)}
            inkedThisTurn={isSpectator ? undefined : opponentInkedThisTurn}
          />

          {/* Notification bar - replaces separator */}
          <DuelNotificationBar
            notifications={duelNotifications}
            isMyTurn={isMyTurn}
            activePlayer={gameState?.activePlayer}
            isSpectator={isSpectator}
            player1Name={getPlayerDisplayName(room?.host) || 'Player 1'}
            player2Name={getPlayerDisplayName(room?.guest) || 'Player 2'}
            currentTurn={gameState?.currentTurn}
          />

          {/* Player area */}
          {!isSpectator && myState && (
            <DuelPlayerArea
              playerState={myState}
              isMyTurn={isMyTurn}
              onTapCard={handleTapCard}
              onMoveToDiscard={handleMoveToDiscard}
              onMoveToInk={handleMoveToInk}
              onReturnToHand={handleReturnToHand}
              onMoveToDeck={handleMoveToDeck}
              onMoveFromDiscardToHand={handleMoveFromDiscardToHand}
              onMoveFromDiscardToInk={handleMoveFromDiscardToInk}
              onMoveFromDiscardToDeck={handleMoveFromDiscardToDeck}
              onMoveFromDiscardToBoard={handleMoveFromDiscardToBoard}
              onMoveFromInkToHand={handleMoveFromInkToHand}
              onMoveFromInkToDiscard={handleMoveFromInkToDiscard}
              onMoveFromInkToBoard={handleMoveFromInkToBoard}
              onMoveFromInkToDeck={handleMoveFromInkToDeck}
              onBoostFromDeck={handleBoostFromDeck}
              onBoostFromHand={handleBoostFromHand}
              onBoostFromDiscard={handleBoostFromDiscard}
              onBoostFromBoard={handleBoostFromBoard}
              onViewStackedCards={handleViewStackedCards}
              onAlter={handleAlter}
              onMoveToLocation={handleMoveToLocation}
              onLeaveLocation={handleLeaveLocation}
              onAddMarker={handleOpenMarkerModal}
              onEditDamage={handleOpenEditDamageModal}
              onRemoveMarker={handleRemoveMarker}
              onRevealInk={revealInkCards}
              onNextTurn={nextTurn}
              targetedBoardCardIds={targetedBoardCardIds}
              selfTargetedBoardCardIds={selfTargetedBoardCardIds}
              onTargetOwnBoardCards={handleChooseOwnBoardCards}
              inkedThisTurn={myInkedThisTurn}
              showLoreOnCards={duelOptions.showLoreOnCards}
              croppedCards={duelOptions.croppedCards}
              multiSelectModifier={duelOptions.multiSelectModifier}
              showDiscardPileExternal={showDiscardPile}
              onDiscardPileClose={() => setShowDiscardPile(false)}
              isDraggingFromHand={isDraggingFromHand}
              isDraggingFromBoard={isDraggingFromBoard}
              teamLogoUrl={getTeamLogoFullUrl(myPlayerNumber === 1 ? room?.host?.team?.logoUrl : room?.guest?.team?.logoUrl)}
              teamLogoBackgroundColor={playerLogoBackgroundColor}
              playmatUrl={currentPlaymatUrl}
            />
          )}

          {/* Spectator view of player 2 */}
          {isSpectator && (
            <DuelOpponentArea
              opponentState={(gameState as SpectatorGameState)?.player2State}
              isSpectator={true}
              isPlayer2={true}
              playerLabel={getPlayerDisplayName(room?.guest)}
              revealedHandCards={player2RevealedHandCards}
              chosenCardIndices={player2ChosenHandCardIndices}
              chosenBoardCardIds={player2TargetedBoardCardIds}
              selfTargetedBoardCardIds={player2SelfTargetedBoardCardIds}
              showLoreOnCards={duelOptions.showLoreOnCards}
              croppedCards={duelOptions.croppedCards}
              opponentJustDrew={player2JustDrew}
              quickTargetModifier={duelOptions.quickTargetModifier}
              multiSelectModifier={duelOptions.multiSelectModifier}
              teamLogoUrl={getTeamLogoFullUrl(room?.guest?.team?.logoUrl)}
              playmatUrl={playmats.player2}
            />
          )}
        </div>

        {/* Side panels */}
        {(showChat || showHistory || showProbabilities) && (
          <div
            className="bg-gray-800 border-l border-gray-700 flex flex-col relative"
            style={{ width: sidePanelWidth }}
          >
            {/* Resize handle */}
            <div
              onMouseDown={handleResizeStart}
              className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-purple-500/50 transition-colors z-10"
            />
            {/* Tabs */}
            <div className="flex border-b border-gray-700">
              <button
                onClick={() => { setShowChat(true); setShowHistory(false); setShowProbabilities(false); }}
                className={`flex-1 px-2 py-3 flex items-center justify-center gap-2 ${
                  showChat ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
                title={t.duel.header.chat}
              >
                <MessageSquare className="w-4 h-4" />
                {sidePanelWidth >= 360 && t.duel.header.chat}
              </button>
              <button
                onClick={() => { setShowHistory(true); setShowChat(false); setShowProbabilities(false); }}
                className={`flex-1 px-2 py-3 flex items-center justify-center gap-2 ${
                  showHistory ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
                title={t.duel.header.history}
              >
                <History className="w-4 h-4" />
                {sidePanelWidth >= 360 && t.duel.header.history}
              </button>
              {room?.trainingMode && !isSpectator && (
                <button
                  onClick={() => { setShowProbabilities(true); setShowChat(false); setShowHistory(false); }}
                  className={`flex-1 px-2 py-3 flex items-center justify-center gap-2 ${
                    showProbabilities ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                  title={t.duel.header.statistics}
                >
                  <BarChart3 className="w-4 h-4" />
                  {sidePanelWidth >= 360 && t.duel.header.statistics}
                </button>
              )}
              <button
                onClick={() => { setShowChat(false); setShowHistory(false); setShowProbabilities(false); }}
                className="px-3 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden flex flex-col">
              {showChat && (
                <DuelChat
                  messages={chat.messages}
                  onSendMessage={chat.sendMessage}
                  canSend={chat.canSendMessages}
                  messagesEndRef={chat.messagesEndRef}
                  spectatorsAllowed={room?.allowSpectators}
                />
              )}
              {showHistory && (
                <DuelHistory entries={history} currentTurn={gameState?.currentTurn} hostId={room?.host?.id} guestId={room?.guest?.id} />
              )}
              {showProbabilities && myState && (
                <DuelProbabilities deck={myState.deck} panelWidth={sidePanelWidth} />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Fixed hand at bottom */}
      {!isSpectator && myState && (
        <DuelHand
          hand={myState.hand}
          onPlayCard={handlePlayCard}
          onInkCard={handleInkCard}
          onDiscardCard={handleDiscardCard}
          onRevealCard={handleRevealCard}
          onMoveToDeck={handleMoveFromHandToDeck}
          chosenByOpponentIndices={chosenHandCardIndices}
          newlyDrawnCardId={newlyDrawnCardId}
          sidePanelOpen={showChat || showHistory || showProbabilities}
          sidePanelWidth={sidePanelWidth}
          sidebarExpanded={sidebarExpanded}
          shortcuts={shortcuts}
          onCardSelectionChange={setHandCardSelected}
          deckCount={myState.deck.length}
          discardPile={myState.discard}
          discardTopCard={myState.discard[myState.discard.length - 1]}
          onOpenDiscardModal={() => setShowDiscardPile(true)}
          showDeckDiscard={true}
          onDraw={handleDrawCard}
          onInkFromDeck={() => inkCard('deck')}
          onRevealTop={revealTopCard}
          onStartScry={startScry}
          onShuffle={shuffleDeck}
          onSearchDeck={() => { startSearchDeck(); }}
          isDraggingFromHand={isDraggingFromHand}
          isDraggingFromBoard={isDraggingFromBoard}
          teamLogoBackgroundColor={playerLogoBackgroundColor}
          playmatUrl={currentPlaymatUrl}
          onRevealFullHand={handleRevealFullHand}
        />
      )}

      {/* Mulligan modal - not for spectators */}
      {!isSpectator && (phase === 'mulligan' || showMulliganCountdown || (phase === 'starting' && myState?.hand?.length === 7)) && myState && (
        <DuelMulliganModal
          hand={myState.hand}
          isWaitingForOpponent={myMulliganReady}
          opponentReady={opponentMulliganReady}
          onComplete={handleMulligan}
          onGameStart={handleGameStart}
          originalCardIds={originalMulliganCardIds || undefined}
          firstPlayer={room?.firstPlayer}
          myPlayerNumber={myPlayerNumber}
          trainingMode={room?.trainingMode}
          deck={myState.deck}
        />
      )}

      {/* Spectator mulligan modal - show for all spectators (with card backs if hands are hidden) */}
      {isSpectator && (phase === 'mulligan' || (player1MulliganReady && player2MulliganReady)) && gameState && 'player1State' in gameState && (
        <DuelSpectatorMulliganModal
          player1Hand={'hand' in (gameState as SpectatorGameState).player1State ? ((gameState as SpectatorGameState).player1State as any).hand : []}
          player2Hand={'hand' in (gameState as SpectatorGameState).player2State ? ((gameState as SpectatorGameState).player2State as any).hand : []}
          player1Name={getPlayerDisplayName(room?.host)}
          player2Name={getPlayerDisplayName(room?.guest)}
          player1Ready={player1MulliganReady}
          player2Ready={player2MulliganReady}
          onGameStart={handleGameStart}
          player1OriginalCardIds={player1OriginalMulliganCardIds || undefined}
          player2OriginalCardIds={player2OriginalMulliganCardIds || undefined}
          canSeeHands={room?.spectatorCanSeeHands ?? false}
          player1HandCount={'handCount' in (gameState as SpectatorGameState).player1State ? ((gameState as SpectatorGameState).player1State as any).handCount : 0}
          player2HandCount={'handCount' in (gameState as SpectatorGameState).player2State ? ((gameState as SpectatorGameState).player2State as any).handCount : 0}
          player1MulliganCount={player1MulliganCount}
          player2MulliganCount={player2MulliganCount}
          firstPlayer={room?.firstPlayer}
        />
      )}

      {/* Scry panel (my active scry) */}
      {localScryState?.isActive && !isScryMinimized && (
        <DuelScryPanel
          scryState={localScryState}
          onMoveCard={moveScryCard}
          onReorderZone={reorderScryZone}
          onComplete={handleCompleteScry}
          onCancel={cancelScry}
          onRevealCard={revealScryCard}
          onToggleRevealScry={toggleScryRevealed}
          isScryRevealed={localScryState?.revealed || false}
          shortcuts={shortcuts}
          onMinimize={() => setIsScryMinimized(true)}
          onDigDeeper={digDeeperScry}
          canDigDeeper={myState ? myState.deck.length > localScryState.count : false}
        />
      )}

      {/* Floating button to return to scry when minimized */}
      {localScryState?.isActive && isScryMinimized && (
        <div className="fixed top-[35%] left-1/2 -translate-x-1/2 z-50">
          <DuelActionButton
            onClick={() => setIsScryMinimized(false)}
            icon={<Eye className="w-5 h-5" />}
            label={t.duel.scry.returnToScry || 'Return to Scry'}
            color="purple"
          />
        </div>
      )}

      {/* Search deck panel */}
      {showSearchDeck && myState && searchDeckCards && !isSearchDeckMinimized && (
        <DuelSearchDeckPanel
          deck={searchDeckCards}
          onAction={async (cardId, action) => {
            try {
              await searchDeckAction(action, cardId);
              setShowSearchDeck(false);
              setSearchDeckCards(null);
            } catch (err) {
              // Error is already handled by the hook
            }
          }}
          onClose={() => { setShowSearchDeck(false); setSearchDeckCards(null); }}
          onMinimize={() => setIsSearchDeckMinimized(true)}
        />
      )}

      {/* Floating button to return to search deck when minimized */}
      {showSearchDeck && isSearchDeckMinimized && (
        <div className="fixed top-[35%] left-1/2 -translate-x-1/2 z-50">
          <DuelActionButton
            onClick={() => setIsSearchDeckMinimized(false)}
            icon={<Search className="w-5 h-5" />}
            label={t.duel.searchDeck?.title || 'Search deck'}
            color="amber"
          />
        </div>
      )}

      {/* Opponent scry panel (read-only, when they reveal their scry) */}
      {opponentScryState && !isSpectator && (
        <DuelScryPanel
          scryState={opponentScryState.scryState}
          onMoveCard={() => {}}
          onReorderZone={() => {}}
          onComplete={() => {}}
          onCancel={() => setOpponentScryState(null)}
          readOnly={true}
          playerName={opponentScryState.playerNumber === 1 ? getPlayerDisplayName(room?.host) || '' : getPlayerDisplayName(room?.guest) || ''}
        />
      )}

      {/* Spectator scry panels (read-only) */}
      {/* Show when: spectatorCanSeeHands is true OR the scry has been revealed by the player */}
      {isSpectator && gameState && 'player1State' in gameState && (() => {
        const spectatorState = gameState as SpectatorGameState;
        const player1ScryFromState = 'scryState' in spectatorState.player1State ? (spectatorState.player1State as any).scryState : null;
        const player2ScryFromState = 'scryState' in spectatorState.player2State ? (spectatorState.player2State as any).scryState : null;

        // Use opponentScryState for real-time updates, fall back to gameState for initial state
        const player1Scry = opponentScryState?.playerNumber === 1 ? opponentScryState.scryState : player1ScryFromState;
        const player2Scry = opponentScryState?.playerNumber === 2 ? opponentScryState.scryState : player2ScryFromState;

        // Show player 1's scry if active AND (spectatorCanSeeHands OR scry is revealed)
        if (player1Scry?.isActive && (room?.spectatorCanSeeHands || player1Scry?.revealed)) {
          return (
            <DuelScryPanel
              scryState={player1Scry}
              onMoveCard={() => {}}
              onReorderZone={() => {}}
              onComplete={() => {}}
              onCancel={() => {}}
              readOnly={true}
              playerName={getPlayerDisplayName(room?.host) || ''}
            />
          );
        }
        // Show player 2's scry if active AND (spectatorCanSeeHands OR scry is revealed)
        if (player2Scry?.isActive && (room?.spectatorCanSeeHands || player2Scry?.revealed)) {
          return (
            <DuelScryPanel
              scryState={player2Scry}
              onMoveCard={() => {}}
              onReorderZone={() => {}}
              onComplete={() => {}}
              onCancel={() => {}}
              readOnly={true}
              playerName={getPlayerDisplayName(room?.guest) || ''}
            />
          );
        }
        return null;
      })()}

      {/* Victory claim modal - show for opponent/spectator to respond, or for claimer to see pending state */}
      {victoryClaimBy && (showVictoryModal || victoryClaimBy === myPlayerNumber) && (
        <DuelVictoryModal
          claimedBy={victoryClaimBy}
          claimerName={victoryClaimBy === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest)}
          isSpectator={isSpectator}
          isPending={!isSpectator && victoryClaimBy === myPlayerNumber}
          onConfirm={() => handleVictoryResponse(true)}
          onReject={() => handleVictoryResponse(false)}
        />
      )}

      {/* Draw claim modal - show for opponent/spectator to respond, or for claimer to see pending state */}
      {drawClaimBy && (showDrawModal || drawClaimBy === myPlayerNumber) && (
        <DuelDrawModal
          claimedBy={drawClaimBy}
          claimerName={drawClaimBy === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest)}
          isSpectator={isSpectator}
          isPending={!isSpectator && drawClaimBy === myPlayerNumber}
          onConfirm={() => handleDrawResponse(true)}
          onReject={() => handleDrawResponse(false)}
        />
      )}

      {/* Marker modal */}
      {showMarkerModal && selectedCardsForMarker.length > 0 && (
        <DuelMarkerModal
          card={selectedCardsForMarker[0]}
          cardCount={selectedCardsForMarker.length}
          editMode={editDamageMode}
          initialDamageValue={initialDamageValue}
          onAddMarker={handleAddMarker}
          onClose={() => { setShowMarkerModal(false); setSelectedCardsForMarker([]); setEditDamageMode(false); setInitialDamageValue(undefined); }}
        />
      )}

      {/* Stacked cards modal */}
      {updatedStackedCardsModalCard && (
        <StackedCardsModal
          parentCard={updatedStackedCardsModalCard}
          isOpen={true}
          onClose={() => setStackedCardsModalCard(null)}
          readOnly={stackedCardsModalIsOpponent}
          onReveal={stackedCardsModalIsOpponent ? undefined : handleRevealStackedCard}
          onMoveToHand={stackedCardsModalIsOpponent ? undefined : (stackedInstanceId) => handleMoveStackedCard(stackedInstanceId, 'hand')}
          onMoveToDiscard={stackedCardsModalIsOpponent ? undefined : (stackedInstanceId) => handleMoveStackedCard(stackedInstanceId, 'discard')}
          onMoveToDeck={stackedCardsModalIsOpponent ? undefined : (stackedInstanceId, position) => handleMoveStackedCard(stackedInstanceId, 'deck', position)}
          onMoveToBoard={stackedCardsModalIsOpponent ? undefined : (stackedInstanceId) => handleMoveStackedCard(stackedInstanceId, 'board')}
          onMoveToInk={stackedCardsModalIsOpponent ? undefined : (stackedInstanceId) => handleMoveStackedCard(stackedInstanceId, 'ink')}
        />
      )}

      {/* Options modal */}
      <DuelOptionsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
        shortcuts={shortcuts}
        onUpdateShortcut={updateShortcut}
        onResetToDefaults={resetToDefaults}
        options={duelOptions}
        onUpdateOptions={handleUpdateOptions}
        playmatSelection={playmatSelection}
        onOpenPlaymatModal={() => setShowPlaymatModal(true)}
      />

      {/* Playmat selection modal */}
      <PlaymatSelectionModal
        isOpen={showPlaymatModal}
        onClose={() => setShowPlaymatModal(false)}
        selection={playmatSelection}
        onSelect={setPlaymatSelection}
      />

      {/* Boost from hand selection modal */}
      {boostFromHandTargetCard && myState && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setBoostFromHandTargetCard(null)}
        >
          <div
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <div>
                <h2 className="text-lg font-semibold text-white">{t.duel.card.selectCardToBoost}</h2>
                <p className="text-sm text-gray-400">
                  {t.duel.card.chooseCardFromHandToBoost.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={boostFromHandTargetCard.cardId}
                    fallbackName={boostFromHandTargetCard.card.fullName || boostFromHandTargetCard.card.name}
                    imageUrl={boostFromHandTargetCard.card.imageUrl}
                    imageUrls={boostFromHandTargetCard.card.imageUrls}
                  />
                  {t.duel.card.chooseCardFromHandToBoost.split('{{card}}')[1] || ''}
                </p>
              </div>
              <button
                onClick={() => setBoostFromHandTargetCard(null)}
                className="text-gray-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {myState.hand.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {t.duel.hand.empty}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {myState.hand.map((card) => (
                    <button
                      key={card.instanceId}
                      onClick={() => handleConfirmBoostFromHand(card)}
                      className="relative rounded-lg overflow-hidden border-2 border-gray-600 hover:border-cyan-500 transition-colors"
                      style={{ paddingTop: '140%' }}
                    >
                      <img
                        src={getLocalizedImageUrl(card.card, language)}
                        alt={card.card.fullName || card.card.name}
                        className="absolute top-0 left-0 w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setBoostFromHandTargetCard(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boost from Discard Card Selection Modal */}
      {boostFromDiscardTargetCard && myState && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setBoostFromDiscardTargetCard(null)}
        >
          <div
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <div>
                <h2 className="text-lg font-semibold text-white">{t.duel.card.selectCardToBoost}</h2>
                <p className="text-sm text-gray-400">
                  {t.duel.card.chooseCardFromDiscardToBoost.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={boostFromDiscardTargetCard.cardId}
                    fallbackName={boostFromDiscardTargetCard.card.fullName || boostFromDiscardTargetCard.card.name}
                    imageUrl={boostFromDiscardTargetCard.card.imageUrl}
                    imageUrls={boostFromDiscardTargetCard.card.imageUrls}
                  />
                  {t.duel.card.chooseCardFromDiscardToBoost.split('{{card}}')[1] || ''}
                </p>
              </div>
              <button
                onClick={() => setBoostFromDiscardTargetCard(null)}
                className="text-gray-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {myState.discard.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {t.duel.card.noCardsInDiscard}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {myState.discard.map((card) => (
                    <button
                      key={card.instanceId}
                      onClick={() => handleConfirmBoostFromDiscard(card)}
                      className="relative rounded-lg overflow-hidden border-2 border-gray-600 hover:border-cyan-500 transition-colors"
                      style={{ paddingTop: '140%' }}
                    >
                      <img
                        src={getLocalizedImageUrl(card.card, language)}
                        alt={card.card.fullName || card.card.name}
                        className="absolute top-0 left-0 w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setBoostFromDiscardTargetCard(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boost from Board Card Selection Modal */}
      {boostFromBoardTargetCard && myState && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setBoostFromBoardTargetCard(null)}
        >
          <div
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <div>
                <h2 className="text-lg font-semibold text-white">{t.duel.card.selectCardToBoost}</h2>
                <p className="text-sm text-gray-400">
                  {t.duel.card.chooseCardFromBoardToBoost.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={boostFromBoardTargetCard.cardId}
                    fallbackName={boostFromBoardTargetCard.card.fullName || boostFromBoardTargetCard.card.name}
                    imageUrl={boostFromBoardTargetCard.card.imageUrl}
                    imageUrls={boostFromBoardTargetCard.card.imageUrls}
                  />
                  {t.duel.card.chooseCardFromBoardToBoost.split('{{card}}')[1] || ''}
                </p>
              </div>
              <button
                onClick={() => setBoostFromBoardTargetCard(null)}
                className="text-gray-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {myState.board.filter(c => c.instanceId !== boostFromBoardTargetCard.instanceId).length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {t.duel.card.noOtherCardsOnBoard}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {myState.board
                    .filter(c => c.instanceId !== boostFromBoardTargetCard.instanceId)
                    .map((card) => (
                    <button
                      key={card.instanceId}
                      onClick={() => handleConfirmBoostFromBoard(card)}
                      className="relative rounded-lg overflow-hidden border-2 border-gray-600 hover:border-cyan-500 transition-colors"
                      style={{ paddingTop: '140%' }}
                    >
                      <img
                        src={getLocalizedImageUrl(card.card, language)}
                        alt={card.card.fullName || card.card.name}
                        className="absolute top-0 left-0 w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setBoostFromBoardTargetCard(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alter Card Selection Modal */}
      {alterTargetCard && myState && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setAlterTargetCard(null)}
        >
          <div
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <div>
                <h2 className="text-lg font-semibold text-white">{t.duel.card.selectCardToAlter}</h2>
                <p className="text-sm text-gray-400">
                  {t.duel.card.chooseCardToAlter.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={alterTargetCard.cardId}
                    fallbackName={alterTargetCard.card.fullName || alterTargetCard.card.name}
                    imageUrl={alterTargetCard.card.imageUrl}
                    imageUrls={alterTargetCard.card.imageUrls}
                  />
                  {t.duel.card.chooseCardToAlter.split('{{card}}')[1] || ''}
                </p>
              </div>
              <button
                onClick={() => setAlterTargetCard(null)}
                className="text-gray-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {myState.hand.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {t.duel.hand.empty}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {myState.hand.map((card) => (
                    <button
                      key={card.instanceId}
                      onClick={() => handleConfirmAlter(card)}
                      className="relative rounded-lg overflow-hidden border-2 border-gray-600 hover:border-amber-500 transition-colors"
                      style={{ paddingTop: '140%' }}
                    >
                      <img
                        src={getLocalizedImageUrl(card.card, language)}
                        alt={card.card.fullName || card.card.name}
                        className="absolute top-0 left-0 w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setAlterTargetCard(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ink cards revealed modal */}
      {revealedInkCards.length > 0 && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => {
            setRevealedInkCards([]);
            setRevealedInkCardsPlayerNumber(null);
            setSelectedRevealedInkCard(null);
            setShowRevealedInkDeckSubmenu(false);
          }}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {isSpectator
                    ? (t.duel.inkZone.playerRevealedInkCards || t.duel.inkZone.opponentRevealedInkCards)
                        .replace('{{player}}', revealedInkCardsPlayerNumber === 1 ? getPlayerDisplayName(room?.host) || '' : getPlayerDisplayName(room?.guest) || '')
                        .replace('{{count}}', String(revealedInkCards.length))
                    : revealedInkCardsPlayerNumber === myPlayerNumber
                      ? t.duel.inkZone.yourRevealedInkCards.replace('{{count}}', String(revealedInkCards.length))
                      : t.duel.inkZone.opponentRevealedInkCards.replace('{{count}}', String(revealedInkCards.length))}
                </h2>
              </div>
              <button
                onClick={() => {
                  setRevealedInkCards([]);
                  setRevealedInkCardsPlayerNumber(null);
                  setSelectedRevealedInkCard(null);
                  setShowRevealedInkDeckSubmenu(false);
                }}
                className="text-gray-400 hover:text-white transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Action buttons - always visible for own cards */}
            {revealedInkCardsPlayerNumber === myPlayerNumber && (() => {
              const selectedCard = selectedRevealedInkCard ? revealedInkCards.find(c => c.instanceId === selectedRevealedInkCard) : null;
              return (
                <div className="mb-4">
                  {/* Card name in amber when selected */}
                  <div className="text-center mb-3">
                    {selectedCard ? (
                      <span className="text-amber-400 font-semibold text-lg">
                        {selectedCard.name}
                      </span>
                    ) : (
                      <span className="text-gray-500 font-semibold text-lg">
                        {t.duel.searchDeck?.selectCardHint || 'Select a card'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <DuelActionButton
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToHand(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      icon={<Hand className="w-4 h-4" />}
                      label={t.duel.inkZone.hand}
                      color="blue"
                      disabled={!selectedRevealedInkCard}
                    />
                    <DuelActionButton
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToBoard(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      icon={<Play className="w-4 h-4" />}
                      label={t.duel.inkZone.board}
                      color="green"
                      disabled={!selectedRevealedInkCard}
                    />
                    <DuelActionButton
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToDiscard(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      icon={<Trash className="w-4 h-4" />}
                      label={t.duel.inkZone.discard}
                      color="red"
                      disabled={!selectedRevealedInkCard}
                    />

                    {/* Deck submenu */}
                    <div className="relative">
                      <DuelActionButton
                        onClick={() => selectedRevealedInkCard && setShowRevealedInkDeckSubmenu(!showRevealedInkDeckSubmenu)}
                        icon={<Layers className="w-4 h-4" />}
                        label={t.duel.inkZone.deck}
                        color="purple"
                        disabled={!selectedRevealedInkCard}
                        suffix={<ChevronDown className={`w-4 h-4 transition-transform ${showRevealedInkDeckSubmenu ? 'rotate-180' : ''}`} />}
                      />
                      {showRevealedInkDeckSubmenu && selectedRevealedInkCard && (
                        <div className="absolute top-full left-0 mt-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px] z-10">
                          <button
                            onClick={() => {
                              const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                              if (card) {
                                handleMoveFromInkToDeck(card, 'top');
                                setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                                setSelectedRevealedInkCard(null);
                                setShowRevealedInkDeckSubmenu(false);
                              }
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                          >
                            <ArrowUp className="w-4 h-4" />
                            {t.duel.inkZone.top}
                          </button>
                          <button
                            onClick={() => {
                              const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                              if (card) {
                                handleMoveFromInkToDeck(card, 'shuffle');
                                setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                                setSelectedRevealedInkCard(null);
                                setShowRevealedInkDeckSubmenu(false);
                              }
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                          >
                            <Shuffle className="w-4 h-4" />
                            {t.duel.inkZone.shuffleIn}
                          </button>
                          <button
                            onClick={() => {
                              const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                              if (card) {
                                handleMoveFromInkToDeck(card, 'bottom');
                                setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                                setSelectedRevealedInkCard(null);
                                setShowRevealedInkDeckSubmenu(false);
                              }
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                          >
                            <ArrowDown className="w-4 h-4" />
                            {t.duel.inkZone.bottom}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {revealedInkCards.map((card) => {
                const isOwn = revealedInkCardsPlayerNumber === myPlayerNumber;
                const isSelected = selectedRevealedInkCard === card.instanceId;
                const localizedImageUrl = card.imageUrl ? getLocalizedImageUrl({ imageUrl: card.imageUrl, imageUrls: card.imageUrls }, language) : undefined;

                return (
                  <div
                    key={card.instanceId}
                    className={`relative cursor-pointer group ${
                      isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800 rounded-lg' : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOwn) {
                        setSelectedRevealedInkCard(isSelected ? null : card.instanceId);
                        setShowRevealedInkDeckSubmenu(false);
                      }
                    }}
                    onTouchStart={isTouchDevice && localizedImageUrl ? () => {
                      inkLongPressTimerRef.current = setTimeout(() => {
                        setZoomedInkCard(localizedImageUrl);
                      }, 400);
                    } : undefined}
                    onTouchEnd={isTouchDevice ? () => {
                      if (inkLongPressTimerRef.current) {
                        clearTimeout(inkLongPressTimerRef.current);
                        inkLongPressTimerRef.current = null;
                      }
                    } : undefined}
                    onTouchMove={isTouchDevice ? () => {
                      if (inkLongPressTimerRef.current) {
                        clearTimeout(inkLongPressTimerRef.current);
                        inkLongPressTimerRef.current = null;
                      }
                    } : undefined}
                  >
                    {localizedImageUrl ? (
                      <div
                        className="w-full rounded-lg overflow-hidden shadow-lg relative border-2 border-gray-600 hover:border-purple-500 transition-colors"
                        style={{ paddingBottom: duelOptions.croppedCards ? '88%' : '140%' }}
                      >
                        <img
                          src={localizedImageUrl}
                          alt={card.name}
                          className="absolute top-0 left-0 w-full"
                          style={duelOptions.croppedCards ? {
                            height: '159%',
                            objectFit: 'cover',
                            objectPosition: 'top',
                          } : {
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                        {/* Tapped overlay */}
                        {card.isTapped && (
                          <div className="absolute inset-0 bg-black/20" />
                        )}
                        {/* Zoom button - hidden on touch devices */}
                        {!isTouchDevice && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setZoomedInkCard(localizedImageUrl);
                            }}
                            className="absolute bottom-1 right-1 bg-black/60 hover:bg-black/80 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            title={t.duel.card.viewCard}
                          >
                            <ZoomIn className="w-4 h-4 text-white" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div
                        className="w-full bg-blue-900/50 rounded-lg flex items-center justify-center border border-blue-600 relative"
                        style={{ paddingBottom: duelOptions.croppedCards ? '88%' : '140%' }}
                      >
                        <span className="absolute inset-0 flex items-center justify-center text-blue-400 text-xs text-center px-2">{card.name}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Zoom overlay for ink cards */}
            {zoomedInkCard && (
              <div
                className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center"
                onClick={() => setZoomedInkCard(null)}
              >
                <img
                  src={zoomedInkCard}
                  alt="Zoomed card"
                  className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating action cards */}
      {floatingActionCards.map((ac) => (
        <FloatingActionCard
          key={ac.id}
          imageUrl={ac.imageUrl}
          position={ac.position}
          variant={ac.variant}
          label={ac.label}
          onComplete={() => setFloatingActionCards(prev => prev.filter(c => c.id !== ac.id))}
        />
      ))}

      {/* Persistent action card (ACTION cards that stay visible until dismissed) */}
      {activeActionCard && (
        <PersistentActionCard
          card={activeActionCard.card}
          isOwner={!isSpectator && activeActionCard.ownerPlayerNumber === myPlayerNumber}
          onDismiss={socketActions.dismissActionCard}
          position={
            isSpectator
              ? (activeActionCard.ownerPlayerNumber === 1 ? 'bottom' : 'top')
              : (activeActionCard.ownerPlayerNumber === myPlayerNumber ? 'top' : 'bottom')
          }
        />
      )}

      {/* Turn overlay animations - your turn on your board (lower), opponent turn on their board (higher) */}
      {showYourTurnOverlay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none pt-[15vh]">
          <div className="animate-your-turn text-4xl sm:text-5xl md:text-6xl font-black text-amber-400 tracking-wider
                          drop-shadow-[0_0_30px_rgba(251,191,36,0.8)]
                          [-webkit-text-stroke:1px_black]
                          [text-shadow:_1px_1px_0_#000,_-1px_-1px_0_#000,_1px_-1px_0_#000,_-1px_1px_0_#000,_0_0_40px_rgba(251,191,36,0.6),_0_0_80px_rgba(251,191,36,0.4)]">
            {t.duel.turnOverlay.yourTurn}
          </div>
        </div>
      )}

      {showOpponentTurnOverlay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none pb-[30vh]">
          <div className="animate-opponent-turn text-4xl sm:text-5xl md:text-6xl font-bold text-blue-400 tracking-wide
                          drop-shadow-[0_0_20px_rgba(96,165,250,0.6)]
                          [-webkit-text-stroke:1px_black]
                          [text-shadow:_1px_1px_0_#000,_-1px_-1px_0_#000,_1px_-1px_0_#000,_-1px_1px_0_#000,_0_0_30px_rgba(96,165,250,0.5)]">
            {t.duel.turnOverlay.opponentTurn}
          </div>
        </div>
      )}

      {/* Spectator turn overlay - positioned based on active player */}
      {turnOverlayPlayer && (
        <div className={`fixed inset-0 z-[100] flex items-center justify-center pointer-events-none ${turnOverlayPlayer === 1 ? 'pb-[30vh]' : 'pt-[15vh]'}`}>
          <div className={`animate-your-turn text-4xl sm:text-5xl md:text-6xl font-black tracking-wider [-webkit-text-stroke:1px_black]
                          ${turnOverlayPlayer === 1
                            ? 'text-amber-400 drop-shadow-[0_0_30px_rgba(251,191,36,0.8)] [text-shadow:_1px_1px_0_#000,_-1px_-1px_0_#000,_1px_-1px_0_#000,_-1px_1px_0_#000,_0_0_40px_rgba(251,191,36,0.6),_0_0_80px_rgba(251,191,36,0.4)]'
                            : 'text-blue-400 drop-shadow-[0_0_30px_rgba(96,165,250,0.8)] [text-shadow:_1px_1px_0_#000,_-1px_-1px_0_#000,_1px_-1px_0_#000,_-1px_1px_0_#000,_0_0_40px_rgba(96,165,250,0.6),_0_0_80px_rgba(96,165,250,0.4)]'
                          }`}>
            {t.duel.turnOverlay.playerTurn?.replace('{{player}}', (turnOverlayPlayer === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest)) || `Player ${turnOverlayPlayer}`)}
          </div>
        </div>
      )}
      </div>
    </div>
  );

  // For touch devices, return content without DndContext (use touch action bar instead)
  if (isTouchDevice) {
    return gameContent;
  }

  // For non-touch devices, wrap with DndContext for drag-and-drop
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {gameContent}

      {/* Dragged card visual - follows cursor */}
      <DragOverlay
        dropAnimation={null}
        style={dragPointerPosition ? {
          position: 'fixed',
          left: dragPointerPosition.x - 60,
          top: dragPointerPosition.y - 138,
          zIndex: 9998,
          transform: 'none',
        } : undefined}
      >
        {(draggedCard || draggedBoardCard) && <DuelHandDraggedCard card={draggedCard || draggedBoardCard!} velocity={dragVelocity} />}
      </DragOverlay>
    </DndContext>
  );
}

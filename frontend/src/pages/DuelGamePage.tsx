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
import { getTranslatedCardName, getTranslatedCardNameAsync, prefetchCardNames } from '../hooks/useCardName';
import { getLocalizedImageUrl } from '../utils/cardImageUtils';
import { DuelSidebar } from '../components/duel/DuelSidebar';
import { DuelPlayerArea } from '../components/duel/DuelPlayerArea';
import { DuelOpponentArea } from '../components/duel/DuelOpponentArea';
import { DuelHand } from '../components/duel/DuelHand';
import { DuelChat } from '../components/duel/DuelChat';
import { DuelHistory } from '../components/duel/DuelHistory';
import { DuelMulliganModal } from '../components/duel/DuelMulliganModal';
import { DuelScryPanel } from '../components/duel/DuelScryPanel';
import { DuelVictoryModal } from '../components/duel/DuelVictoryModal';
import { DuelMarkerModal } from '../components/duel/DuelMarkerModal';
import { StackedCardsModal } from '../components/duel/StackedCardsModal';
import { DuelOptionsModal, DuelOptions, DEFAULT_DUEL_OPTIONS } from '../components/duel/DuelKeyboardShortcutsModal';
import { DuelCardReference } from '../components/duel/DuelCardReference';
import { Confetti } from '../components/ui/Confetti';
import type { CardInGame, SpectatorGameState, DuelActionType, ScryState } from '../types/duel.types';
import { getPlayerDisplayName } from '../types/duel.types';
import type { DuelShortcutAction } from '../config/duelKeyboardShortcuts';
import {
  Loader2,
  MessageSquare,
  History,
  X,
  AlertTriangle,
  Hand,
  Trash2,
  Play,
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
  ZoomIn,
} from 'lucide-react';

export function DuelGamePage() {
  const { code } = useParams<{ code: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // UI state
  const [showChat, setShowChat] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sidePanelWidth, setSidePanelWidth] = useState(320); // Default w-80 = 320px
  const isResizingRef = useRef(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [victoryClaimBy, setVictoryClaimBy] = useState<1 | 2 | null>(null);
  const [showMarkerModal, setShowMarkerModal] = useState(false);
  const [selectedCardsForMarker, setSelectedCardsForMarker] = useState<CardInGame[]>([]);
  const [gameEnded, setGameEnded] = useState(false);
  const [winner, setWinner] = useState<{ id: string; reason: string } | null>(null);
  const [lastPlayedByPlayer1, setLastPlayedByPlayer1] = useState<CardInGame | null>(null);
  const [lastPlayedByPlayer2, setLastPlayedByPlayer2] = useState<CardInGame | null>(null);
  const [revealedByPlayer1, setRevealedByPlayer1] = useState<{ imageUrl: string; imageUrls?: Record<string, string>; name: string; context: string; cardType?: string } | null>(null);
  const [revealedByPlayer2, setRevealedByPlayer2] = useState<{ imageUrl: string; imageUrls?: Record<string, string>; name: string; context: string; cardType?: string } | null>(null);
  const [chosenHandCardIndices, setChosenHandCardIndices] = useState<number[]>([]);
  const [chosenHandCardInstanceIds, setChosenHandCardInstanceIds] = useState<string[]>([]); // Track by instanceId for verification
  const [chosenBoardCardIds, setChosenBoardCardIds] = useState<string[]>([]);
  const [targetedBoardCardIds, setTargetedBoardCardIds] = useState<string[]>([]);
  const [opponentRevealedHandCards, setOpponentRevealedHandCards] = useState<{ instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }[]>([]);
  const [revealedInkCards, setRevealedInkCards] = useState<{ instanceId: string; cardId: string; name: string; imageUrl?: string; imageUrls?: Record<string, string>; isTapped: boolean }[]>([]);
  const [revealedInkCardsPlayerNumber, setRevealedInkCardsPlayerNumber] = useState<1 | 2 | null>(null);
  const [selectedRevealedInkCard, setSelectedRevealedInkCard] = useState<string | null>(null);
  const [showRevealedInkDeckSubmenu, setShowRevealedInkDeckSubmenu] = useState(false);
  const [zoomedInkCard, setZoomedInkCard] = useState<string | null>(null);
  const [myMulliganReady, setMyMulliganReady] = useState(false);
  const [opponentMulliganReady, setOpponentMulliganReady] = useState(false);
  const [showMulliganCountdown, setShowMulliganCountdown] = useState(false);
  const [originalMulliganCardIds, setOriginalMulliganCardIds] = useState<Set<string> | null>(null);
  const myMulliganReadyRef = useRef(myMulliganReady);
  myMulliganReadyRef.current = myMulliganReady;
  const [newlyDrawnCardId, setNewlyDrawnCardId] = useState<string | null>(null);
  const [opponentJustDrew, setOpponentJustDrew] = useState(false);
  const [myInkedThisTurn, setMyInkedThisTurn] = useState(0);
  const [opponentInkedThisTurn, setOpponentInkedThisTurn] = useState(0);
  const [stackedCardsModalCard, setStackedCardsModalCard] = useState<CardInGame | null>(null);
  const [stackedCardsModalIsOpponent, setStackedCardsModalIsOpponent] = useState(false);
  const [boostFromHandTargetCard, setBoostFromHandTargetCard] = useState<CardInGame | null>(null);
  const [boostFromDiscardTargetCard, setBoostFromDiscardTargetCard] = useState<CardInGame | null>(null);
  const [alterTargetCard, setAlterTargetCard] = useState<CardInGame | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [handCardSelected, setHandCardSelected] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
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

  // Responsive sidebar: collapse on smaller screens
  useEffect(() => {
    const handleResize = () => {
      setSidebarExpanded(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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
      // Min 240px, Max 480px
      setSidePanelWidth(Math.min(480, Math.max(240, newWidth)));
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

  // Turn overlay animations
  const [showYourTurnOverlay, setShowYourTurnOverlay] = useState(false);
  const [showOpponentTurnOverlay, setShowOpponentTurnOverlay] = useState(false);
  const [lastPlayedAnimating, setLastPlayedAnimating] = useState(false);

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
    addHistoryEntry,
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
    moveToLocation,
    leaveLocation,
    startScry,
    moveScryCard,
    reorderScryZone,
    completeScry,
    cancelScry,
    revealScryCard,
    toggleScryRevealed,
    revealTopCard,
    revealHandCard,
    revealFullHand,
    chooseOpponentHandCards,
    chooseOpponentBoardCards,
    shuffleDeck,
    revealInkCards,
    nextTurn,
    updateLore,
    surrender,
    declareVictory,
    respondToVictoryClaim,
    boostFromDeck,
    boostFromHand,
    boostFromDiscard,
    revealStackedCard,
    moveStackedCard,
    alterFromHand,
    fetchGameState,
  } = useDuelGame({
    roomCode: code,
    onError: (error) => showToast(error, 'error'),
  });

  // Socket connection
  const {
    isConnected,
  } = useDuelSocket({
    roomCode: code,
    events: {
      onStateSync: (state) => {
        // State is now sent directly via Socket.IO after each action
        updateStateFromSync(state);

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
        // Track last played card per player (from hand, ink, or discard to board)
        const playActions = ['PLAY_CARD', 'MOVE_FROM_INK_TO_BOARD', 'MOVE_FROM_DISCARD_TO_BOARD'];
        if (playActions.includes(action.type) && action.data?.card) {
          if (action.playerNumber === 1) {
            setLastPlayedByPlayer1(action.data.card as CardInGame);
          } else {
            setLastPlayedByPlayer2(action.data.card as CardInGame);
          }
          // Trigger animation when opponent plays a card
          if (action.playerNumber !== myPlayerNumber) {
            setLastPlayedAnimating(true);
            setTimeout(() => setLastPlayedAnimating(false), 3000);
          }
        }
        // Show toast for shuffle
        if (action.type === 'SHUFFLE_DECK') {
          const shufflePlayerName = action.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
          showToast(t.duel.notifications.shuffledDeck.replace('{{player}}', shufflePlayerName || `Player ${action.playerNumber}`), 'info', 3000);
        }
        // Show toast for card movements
        const card = action.data?.card as CardInGame | undefined;
        const cardName = card?.cardId
          ? getTranslatedCardName(queryClient, card.cardId, language, card.card?.fullName || card.card?.name)
          : card?.card?.fullName || card?.card?.name || 'Card';
        const cardImage = card?.card?.imageUrl
          ? getLocalizedImageUrl({ imageUrl: card.card.imageUrl, imageUrls: card.card.imageUrls }, language)
          : undefined;
        const cardInstanceId = card?.instanceId;

        // Check if opponent played/discarded/inked a card that was in our chosen selection
        const isOpponentAction = action.playerNumber !== myPlayerNumber;
        const actionPlayerName = action.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
        const wasChosenByMe = cardInstanceId && chosenHandCardInstanceIds.includes(cardInstanceId);
        const chosenIndicator = wasChosenByMe ? ' ✓ (was chosen)' : '';
        const notChosenWarning = isOpponentAction && chosenHandCardInstanceIds.length > 0 && cardInstanceId && !wasChosenByMe;

        // Actions from hand that we track for chosen card verification
        if (action.type === 'PLAY_CARD' && isOpponentAction && card) {
          if (wasChosenByMe) {
            showToast(t.duel.notifications.opponentPlayedChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'success', 5000, { imageUrl: cardImage });
            // Remove from chosen list
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          } else if (notChosenWarning) {
            showToast(t.duel.notifications.opponentPlayedNotChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'warning', 5000, { imageUrl: cardImage });
          }
        }
        if (action.type === 'DISCARD_CARD' && isOpponentAction && card) {
          if (wasChosenByMe) {
            showToast(t.duel.notifications.opponentDiscardedChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'success', 5000, { imageUrl: cardImage });
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          } else if (notChosenWarning) {
            showToast(t.duel.notifications.opponentDiscardedNotChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'warning', 5000, { imageUrl: cardImage });
          }
        }
        if (action.type === 'INK_CARD_FROM_HAND' && isOpponentAction) {
          if (card && wasChosenByMe) {
            showToast(t.duel.notifications.opponentInkedChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'success', 5000, { imageUrl: cardImage });
            setChosenHandCardInstanceIds(prev => prev.filter(id => id !== cardInstanceId));
          } else if (card && notChosenWarning) {
            showToast(t.duel.notifications.opponentInkedNotChosen.replace('{{player}}', actionPlayerName || '').replace('{{card}}', cardName), 'warning', 5000, { imageUrl: cardImage });
          } else if (!card) {
            // Hidden ink from hand
            showToast(t.duel.notifications.opponentInkedFromHand.replace('{{player}}', actionPlayerName || ''), 'info', 2000);
          }
        }
        if (action.type === 'INK_CARD_FROM_DECK' && isOpponentAction) {
          // Ink from deck is always hidden
          showToast(t.duel.notifications.opponentInkedFromDeck.replace('{{player}}', actionPlayerName || ''), 'info', 2000);
        }

        if (action.type === 'MOVE_TO_HAND') {
          showToast(t.duel.notifications.cardToHand.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName) + chosenIndicator, 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'MOVE_TO_DISCARD') {
          showToast(t.duel.notifications.cardToDiscard.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName) + chosenIndicator, 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'MOVE_TO_DECK') {
          const position = action.data?.position as string;
          const destination = position === 'top' ? t.duel.history.topOfDeck : position === 'bottom' ? t.duel.history.bottomOfDeck : t.duel.history.deck;
          showToast(t.duel.notifications.cardToDeck.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName).replace('{{destination}}', destination) + chosenIndicator, 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'INK_CARD_FROM_BOARD') {
          showToast(t.duel.notifications.cardToInk.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName), 'info', 3000, { imageUrl: cardImage });
        }
        // Toasts for movements from discard
        if (action.type === 'MOVE_FROM_DISCARD_TO_HAND') {
          showToast(t.duel.notifications.cardDiscardToHand.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName), 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_INK') {
          showToast(t.duel.notifications.cardDiscardToInk.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName), 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_DECK') {
          const position = action.data?.position as string;
          const destination = position === 'top' ? t.duel.history.topOfDeck : position === 'bottom' ? t.duel.history.bottomOfDeck : t.duel.history.deck;
          showToast(t.duel.notifications.cardDiscardToDeck.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName).replace('{{destination}}', destination), 'info', 3000, { imageUrl: cardImage });
        }
        if (action.type === 'MOVE_FROM_DISCARD_TO_BOARD') {
          showToast(t.duel.notifications.cardDiscardToBoard.replace('{{player}}', String(action.playerNumber)).replace('{{card}}', cardName), 'info', 3000, { imageUrl: cardImage });
        }

        // Track ink actions for turn counter
        const isInkAction = ['INK_CARD_FROM_HAND', 'INK_CARD_FROM_DECK', 'INK_CARD_FROM_BOARD', 'MOVE_FROM_DISCARD_TO_INK'].includes(action.type);
        if (isInkAction) {
          // INK_CARD_FROM_BOARD may include stacked cards, use inkedCount if available
          const inkedCount = typeof action.data?.inkedCount === 'number' ? action.data.inkedCount : 1;
          if (action.playerNumber === myPlayerNumber) {
            setMyInkedThisTurn(prev => prev + inkedCount);
          } else {
            setOpponentInkedThisTurn(prev => prev + inkedCount);
          }
        }

        // Add to history in real-time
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
      },
      onTurnChanged: (data) => {
        const activePlayerName = data.activePlayer === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
        // Show toast only for spectators (players have the overlay animation instead)
        if (isSpectator) {
          showToast(t.duel.notifications.turnInfo.replace('{{turn}}', String(data.turn)).replace('{{player}}', activePlayerName || String(data.activePlayer)), 'info');
        }
        // Reset ink counters on turn change
        setMyInkedThisTurn(0);
        setOpponentInkedThisTurn(0);
        // State is now synced via onStateSync, no need to refetch

        // Show turn overlay animation (skip turn 1 to avoid confusing first player)
        if (data.turn > 1 && !isSpectator) {
          if (data.activePlayer === myPlayerNumber) {
            setShowYourTurnOverlay(true);
            setTimeout(() => setShowYourTurnOverlay(false), 2000);
          } else {
            setShowOpponentTurnOverlay(true);
            setTimeout(() => setShowOpponentTurnOverlay(false), 1500);
          }
        }
      },
      onLoreUpdated: () => {
        // State is now synced via onStateSync, no need to refetch
      },
      onCardRevealed: async (data) => {
        // Check if this revealed card was in our chosen selection
        const isOpponentAction = data.playerNumber !== myPlayerNumber;
        const revealPlayerName = data.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
        const wasChosenByMe = chosenHandCardInstanceIds.includes(data.card.instanceId);
        const localizedCardImage = getLocalizedImageUrl({ imageUrl: data.card.imageUrl, imageUrls: data.card.imageUrls }, language);

        // Only show toast when opponent reveals a card (not when I reveal my own cards)
        if (isOpponentAction) {
          // Use async version to ensure we have the translated name before showing toast
          const localizedCardName = await getTranslatedCardNameAsync(queryClient, data.card.cardId, language, data.card.name);
          if (wasChosenByMe) {
            showToast(t.duel.notifications.opponentRevealedChosen.replace('{{player}}', revealPlayerName || '').replace('{{card}}', localizedCardName), 'success', 5000, { imageUrl: localizedCardImage });
          } else if (data.context.includes('scry')) {
            // Card was revealed from scry
            showToast(t.duel.notifications.revealedFromScry.replace('{{player}}', revealPlayerName || '').replace('{{card}}', localizedCardName), 'info', 3000, { imageUrl: localizedCardImage });
          } else if (data.context.includes('ink')) {
            // Card was inked (revealed while being added to ink zone)
            showToast(t.duel.notifications.playerInked.replace('{{player}}', revealPlayerName || '').replace('{{card}}', localizedCardName), 'info', 3000, { imageUrl: localizedCardImage });
          } else {
            showToast(t.duel.notifications.playerRevealed.replace('{{player}}', revealPlayerName || '').replace('{{card}}', localizedCardName), 'info', 3000, { imageUrl: localizedCardImage });
          }
        }

        const revealedCard = {
          imageUrl: data.card.imageUrl,
          imageUrls: data.card.imageUrls,
          name: data.card.name,
          context: data.context,
          cardType: data.card.cardType,
        };
        if (data.playerNumber === 1) {
          setRevealedByPlayer1(revealedCard);
        } else {
          setRevealedByPlayer2(revealedCard);
        }
        // If opponent revealed a card from their hand (but not inked), add it to the revealed hand cards list
        // Cards that are inked go directly to ink zone, not displayed in hand
        if (data.context.includes('hand') && !data.context.includes('ink') && data.playerNumber !== myPlayerNumber) {
          setOpponentRevealedHandCards(prev => {
            // Check if card is already in the list (avoid duplicates)
            if (prev.some(c => c.instanceId === data.card.instanceId)) {
              return prev;
            }
            return [...prev, {
              instanceId: data.card.instanceId,
              cardId: data.card.cardId,
              name: data.card.name,
              imageUrl: data.card.imageUrl,
              imageUrls: data.card.imageUrls,
            }];
          });
        }
      },
      onOpponentAction: (data) => {
        // Get opponent's info
        const opponentPlayer = data.playerNumber === 1 ? room?.host : room?.guest;
        const opponentName = getPlayerDisplayName(opponentPlayer, '');
        // Show toast and animation for opponent draw actions
        if (data.type === 'DRAW_CARD') {
          showToast(t.duel.notifications.opponentDrewCard.replace('{{player}}', opponentName), 'info', 2000);
          setOpponentJustDrew(true);
          setTimeout(() => setOpponentJustDrew(false), 2500);
        }
        // Show toast for scry actions
        if (data.type === 'SCRY_START' && data.scryCount) {
          showToast(t.duel.notifications.opponentScrying.replace('{{player}}', opponentName).replace('{{count}}', String(data.scryCount)), 'info', 3000);
        }
        // Track opponent's scry ink actions and add to history
        if (data.type === 'SCRY_COMPLETE') {
          if (data.toInk && data.toInk > 0) {
            setOpponentInkedThisTurn(prev => prev + (data.toInk ?? 0));
          }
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
          showToast(t.duel.notifications.victoryRejected, 'info');
          setVictoryClaimBy(null);
        }
      },
      onGameCompleted: (data) => {
        setGameEnded(true);
        setWinner({ id: data.winnerId || '', reason: data.reason });
        showToast(
          data.reason === 'surrender'
            ? t.duel.notifications.gameEndedSurrender
            : t.duel.notifications.gameCompleted,
          'info'
        );
      },
      onChatMessage: (message) => {
        chat.addMessage(message);
        if (!showChat) {
          showToast(`${message.senderName}: ${message.content}`, 'info');
        }
      },
      onHandCardsChosen: (data) => {
        // If I'm the target player, show which cards were chosen
        if (data.targetPlayerNumber === myPlayerNumber) {
          const chooserName = data.chooserPlayerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
          setChosenHandCardIndices(data.cardIndices);
          showToast(t.duel.notifications.opponentChoseHand.replace('{{player}}', chooserName || '').replace('{{count}}', String(data.cardIndices.length)), 'info');
        }
        // If I'm the chooser, store the instanceIds to verify opponent's actions
        if (data.chooserPlayerNumber === myPlayerNumber) {
          setChosenHandCardInstanceIds(data.cardInstanceIds);
        }
      },
      onBoardCardsChosen: (data) => {
        // If I'm the target player, show which of my board cards were chosen
        if (data.targetPlayerNumber === myPlayerNumber) {
          const chooserName = data.chooserPlayerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
          setTargetedBoardCardIds(data.cardInstanceIds);
          showToast(t.duel.notifications.opponentTargetedBoard.replace('{{player}}', chooserName || '').replace('{{count}}', String(data.cardInstanceIds.length)), 'info');
          // Clear after 5 seconds
          setTimeout(() => setTargetedBoardCardIds([]), 5000);
        }
        // If I'm the chooser, update the chosen IDs for visual feedback
        if (data.chooserPlayerNumber === myPlayerNumber) {
          setChosenBoardCardIds(data.cardInstanceIds);
          // Clear after 5 seconds
          setTimeout(() => setChosenBoardCardIds([]), 5000);
        }
      },
      onFullHandRevealed: (data) => {
        // If opponent revealed their hand, show it
        if (data.playerNumber !== myPlayerNumber) {
          const playerName = data.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
          setOpponentRevealedHandCards(data.cards);
          showToast(t.duel.notifications.opponentRevealedHand.replace('{{player}}', playerName || '').replace('{{count}}', String(data.cards.length)), 'info');
        }
      },
      onInkCardsRevealed: (data) => {
        // Show ink cards revealed (either by opponent or by self for confirmation)
        setRevealedInkCards(data.cards);
        setRevealedInkCardsPlayerNumber(data.playerNumber);
        if (data.playerNumber !== myPlayerNumber) {
          const playerName = data.playerNumber === 1 ? getPlayerDisplayName(room?.host) : getPlayerDisplayName(room?.guest);
          showToast(t.duel.notifications.opponentRevealedInk.replace('{{player}}', playerName || '').replace('{{count}}', String(data.cards.length)), 'info');
        } else {
          showToast(t.duel.notifications.youRevealedInk.replace('{{count}}', String(data.cards.length)), 'success');
        }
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
        // Track when opponent is ready for mulligan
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
        }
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

  // Handle mulligan
  const handleMulligan = useCallback(async (decision: 'keep_all' | 'mulligan_all' | 'mulligan_partial', cardIds?: string[]) => {
    try {
      if (decision !== 'keep_all') {
        await processMulligan({
          type: decision,
          cardInstanceIds: cardIds,
        });
      }
      // Finish mulligan for this player
      const result = await finishMulligan();
      setMyMulliganReady(true);

      // If both players are ready, show countdown before starting
      if (result.bothReady) {
        setShowMulliganCountdown(true);
      }
    } catch {
      // Error handled by hook
    }
  }, [processMulligan, finishMulligan]);

  // Handle draw card with animation
  const handleDrawCard = useCallback(async () => {
    try {
      const result = await drawCard();
      if (result?.card) {
        // Set newly drawn card to trigger animation
        setNewlyDrawnCardId(result.card.instanceId);
        // Clear the animation after 1 second
        setTimeout(() => setNewlyDrawnCardId(null), 1000);
      }
    } catch {
      // Error handled by hook
    }
  }, [drawCard]);

  // Handle card actions
  const handlePlayCard = useCallback(async (card: CardInGame) => {
    try {
      await playCard(card.instanceId);
      // Update last played card for local player
      if (myPlayerNumber === 1) {
        setLastPlayedByPlayer1(card);
      } else if (myPlayerNumber === 2) {
        setLastPlayedByPlayer2(card);
      }
    } catch {
      // Error handled by hook
    }
  }, [playCard, myPlayerNumber]);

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
      showToast(t.duel.notifications.handRevealed, 'success');
    } catch {
      // Error handled by hook
    }
  }, [revealFullHand, showToast, t.duel.notifications.handRevealed]);

  // Handle scry complete with ink tracking
  const handleCompleteScry = useCallback(async () => {
    // Track scry summary before completing
    const toHandCount = localScryState?.toHand?.length || 0;
    const toTopCount = localScryState?.toTop?.length || 0;
    const toBottomCount = localScryState?.toBottom?.length || 0;
    const toInkCount = localScryState?.toInk?.length || 0;
    const toDiscardCount = localScryState?.toDiscard?.length || 0;
    try {
      await completeScry();
      // Update ink counter after successful scry
      if (toInkCount > 0) {
        setMyInkedThisTurn(prev => prev + toInkCount);
      }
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
  }, [completeScry, localScryState, myPlayerNumber, room, gameState, addHistoryEntry]);

  const handleChooseOpponentHandCards = useCallback(async (cardIndices: number[]) => {
    try {
      await chooseOpponentHandCards(cardIndices);
      showToast(t.duel.notifications.choseFromHand.replace('{{count}}', String(cardIndices.length)), 'success');
    } catch {
      // Error handled by hook
    }
  }, [chooseOpponentHandCards, showToast, t.duel.notifications.choseFromHand]);

  const handleChooseOpponentBoardCards = useCallback(async (cardInstanceIds: string[]) => {
    try {
      await chooseOpponentBoardCards(cardInstanceIds);
      showToast(t.duel.notifications.targetedBoard.replace('{{count}}', String(cardInstanceIds.length)), 'success');
    } catch {
      // Error handled by hook
    }
  }, [chooseOpponentBoardCards, showToast, t.duel.notifications.targetedBoard]);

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
      // Update last played card for local player
      if (myPlayerNumber === 1) {
        setLastPlayedByPlayer1(card);
      } else if (myPlayerNumber === 2) {
        setLastPlayedByPlayer2(card);
      }
    } catch {
      // Error handled by hook
    }
  }, [moveFromDiscardToBoard, myPlayerNumber]);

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
      // Update last played card for local player
      if (myPlayerNumber === 1) {
        setLastPlayedByPlayer1(card);
      } else if (myPlayerNumber === 2) {
        setLastPlayedByPlayer2(card);
      }
    } catch {
      // Error handled by hook
    }
  }, [moveFromInkToBoard, myPlayerNumber]);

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
      // Add marker to all selected cards
      for (const card of selectedCardsForMarker) {
        await addMarker(card.instanceId, type, value);
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      setShowMarkerModal(false);
      setSelectedCardsForMarker([]);
    } catch {
      // Error handled by hook
    }
  }, [addMarker, selectedCardsForMarker]);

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
    setShowMarkerModal(true);
  }, []);

  // Handle victory response
  const handleVictoryResponse = useCallback(async (confirm: boolean) => {
    try {
      await respondToVictoryClaim(confirm);
      setShowVictoryModal(false);
    } catch {
      // Error handled by hook
    }
  }, [respondToVictoryClaim]);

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
      drawStartingHand('classic').catch(() => {
        // Error handled by hook
        setHasDrawnStartingHand(false); // Allow retry on error
      });
    }
  }, [phase, myState, room, hasDrawnStartingHand, isSpectator, drawStartingHand]);

  // Capture original mulligan hand card IDs when entering mulligan phase
  useEffect(() => {
    if (phase === 'mulligan' && myState?.hand && !originalMulliganCardIds) {
      setOriginalMulliganCardIds(new Set(myState.hand.map(c => c.instanceId)));
    }
    // Reset when leaving mulligan phase (and countdown is done)
    if (phase !== 'mulligan' && !showMulliganCountdown && originalMulliganCardIds) {
      setOriginalMulliganCardIds(null);
    }
  }, [phase, myState?.hand, originalMulliganCardIds, showMulliganCountdown]);

  // Keyboard shortcuts handler
  const handleShortcutAction = useCallback((action: DuelShortcutAction) => {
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
        updateLore(-1);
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
    enabled: !isSpectator && !!myState && phase !== 'mulligan' && !localScryState?.isActive && !showShortcutsModal && !handCardSelected,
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
    const isWinner = winner.id === user?.id;
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <SEO title="Game Over" description="Duel completed" path={`/duel/${code}/game`} />
        {isWinner && <Confetti />}
        <div className="text-center">
          <div className={`text-6xl mb-4 ${isWinner ? 'text-green-500' : 'text-red-500'}`}>
            {isWinner ? '🎉' : '😔'}
          </div>
          <h1 className={`text-4xl font-bold mb-4 ${isWinner ? 'text-green-400' : 'text-red-400'}`}>
            {isWinner ? t.duel.gameEnd.victory : t.duel.gameEnd.defeat}
          </h1>
          <p className="text-gray-400 mb-8">
            {winner.reason === 'surrender' ? t.duel.gameEnd.surrenderReason : t.duel.gameEnd.completedReason}
          </p>
          <button
            onClick={() => navigate('/duel')}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            {t.duel.gameEnd.backToLobby}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-900 flex overflow-hidden">
      <SEO title={`Duel - ${code}`} description="Playing duel" path={`/duel/${code}/game`} />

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
        onToggleChat={() => {
          if (showChat) {
            setShowChat(false);
          } else {
            setShowChat(true);
            setShowHistory(false);
          }
        }}
        onToggleHistory={() => {
          if (showHistory) {
            setShowHistory(false);
          } else {
            setShowHistory(true);
            setShowChat(false);
          }
        }}
        onOpenShortcuts={() => setShowShortcutsModal(true)}
        onUpdateLore={updateLore}
        onRevealFullHand={handleRevealFullHand}
        shortcuts={shortcuts}
        myInkedThisTurn={myInkedThisTurn}
        opponentInkedThisTurn={opponentInkedThisTurn}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Main game area */}
        <main className="flex-1 flex overflow-hidden">
        {/* Game board */}
        <div className="flex-1 flex flex-col">
          {/* Opponent area */}
          <DuelOpponentArea
            opponentState={opponentState}
            isSpectator={isSpectator}
            spectatorState={isSpectator ? (gameState as SpectatorGameState) : undefined}
            lastPlayedCard={(myPlayerNumber === 1 ? lastPlayedByPlayer2 : lastPlayedByPlayer1) ?? undefined}
            lastPlayedAnimating={lastPlayedAnimating}
            revealedCard={(myPlayerNumber === 1 ? revealedByPlayer2 : revealedByPlayer1) ?? undefined}
            onChooseHandCards={handleChooseOpponentHandCards}
            onChooseBoardCards={handleChooseOpponentBoardCards}
            chosenBoardCardIds={chosenBoardCardIds}
            revealedHandCards={opponentRevealedHandCards}
            opponentJustDrew={opponentJustDrew}
            onViewStackedCards={handleViewOpponentStackedCards}
            showLoreOnCards={duelOptions.showLoreOnCards}
          />

          {/* Separator - green when it's my turn */}
          <div className={`h-1.5 bg-gradient-to-r from-transparent ${isMyTurn ? 'via-emerald-500' : 'via-purple-500'} to-transparent transition-all duration-500 ${isMyTurn ? 'shadow-[0_0_15px_rgba(52,211,153,0.6)]' : 'shadow-[0_0_10px_rgba(139,92,246,0.4)]'}`} />

          {/* Player area */}
          {!isSpectator && myState && (
            <DuelPlayerArea
              playerState={myState}
              isMyTurn={isMyTurn}
              onDraw={handleDrawCard}
              onInkFromDeck={() => inkCard('deck')}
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
              onViewStackedCards={handleViewStackedCards}
              onAlter={handleAlter}
              onMoveToLocation={handleMoveToLocation}
              onLeaveLocation={handleLeaveLocation}
              onAddMarker={handleOpenMarkerModal}
              onRemoveMarker={handleRemoveMarker}
              onStartScry={startScry}
              onRevealTop={revealTopCard}
              onRevealInk={revealInkCards}
              onShuffle={shuffleDeck}
              onNextTurn={nextTurn}
              lastPlayedCard={(myPlayerNumber === 1 ? lastPlayedByPlayer1 : lastPlayedByPlayer2) ?? undefined}
              revealedCard={(myPlayerNumber === 1 ? revealedByPlayer1 : revealedByPlayer2) ?? undefined}
              targetedBoardCardIds={targetedBoardCardIds}
              inkedThisTurn={myInkedThisTurn}
              showLoreOnCards={duelOptions.showLoreOnCards}
            />
          )}

          {/* Spectator view of player 2 */}
          {isSpectator && (
            <DuelOpponentArea
              opponentState={(gameState as SpectatorGameState)?.player2State}
              isSpectator={true}
              isPlayer2={true}
              showLoreOnCards={duelOptions.showLoreOnCards}
            />
          )}
        </div>

        {/* Side panels */}
        {(showChat || showHistory) && (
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
                onClick={() => { setShowChat(true); setShowHistory(false); }}
                className={`flex-1 px-4 py-3 flex items-center justify-center gap-2 ${
                  showChat ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Chat
              </button>
              <button
                onClick={() => { setShowHistory(true); setShowChat(false); }}
                className={`flex-1 px-4 py-3 flex items-center justify-center gap-2 ${
                  showHistory ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <History className="w-4 h-4" />
                History
              </button>
              <button
                onClick={() => { setShowChat(false); setShowHistory(false); }}
                className="px-3 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">
              {showChat && (
                <DuelChat
                  messages={chat.messages}
                  onSendMessage={chat.sendMessage}
                  canSend={chat.canSendMessages}
                  messagesEndRef={chat.messagesEndRef}
                />
              )}
              {showHistory && (
                <DuelHistory entries={history} />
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
          sidePanelOpen={showChat || showHistory}
          sidePanelWidth={sidePanelWidth}
          sidebarExpanded={sidebarExpanded}
          shortcuts={shortcuts}
          onCardSelectionChange={setHandCardSelected}
        />
      )}

      {/* Mulligan modal */}
      {(phase === 'mulligan' || showMulliganCountdown) && myState && (
        <DuelMulliganModal
          hand={myState.hand}
          isWaitingForOpponent={myMulliganReady}
          opponentReady={opponentMulliganReady}
          onComplete={handleMulligan}
          onGameStart={() => setShowMulliganCountdown(false)}
          originalCardIds={originalMulliganCardIds || undefined}
        />
      )}

      {/* Scry panel (my active scry) */}
      {localScryState?.isActive && (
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
        />
      )}

      {/* Opponent scry panel (read-only, when they reveal their scry) */}
      {opponentScryState && (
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

      {/* Victory claim modal */}
      {showVictoryModal && victoryClaimBy && victoryClaimBy !== myPlayerNumber && (
        <DuelVictoryModal
          claimedBy={victoryClaimBy}
          onConfirm={() => handleVictoryResponse(true)}
          onReject={() => handleVictoryResponse(false)}
        />
      )}

      {/* Marker modal */}
      {showMarkerModal && selectedCardsForMarker.length > 0 && (
        <DuelMarkerModal
          card={selectedCardsForMarker[0]}
          cardCount={selectedCardsForMarker.length}
          onAddMarker={handleAddMarker}
          onClose={() => { setShowMarkerModal(false); setSelectedCardsForMarker([]); }}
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

      {/* Victory claim pending indicator */}
      {victoryClaimBy === myPlayerNumber && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-yellow-500/20 border border-yellow-500 rounded-lg px-4 py-2 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-500" />
          <span className="text-yellow-400">Waiting for opponent to confirm victory...</span>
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
                  {revealedInkCardsPlayerNumber === myPlayerNumber
                    ? t.duel.inkZone.yourRevealedInkCards.replace('{{count}}', String(revealedInkCards.length))
                    : t.duel.inkZone.opponentRevealedInkCards.replace('{{count}}', String(revealedInkCards.length))}
                </h2>
                {revealedInkCardsPlayerNumber === myPlayerNumber && (
                  <p className="text-sm text-gray-400 mt-1">{t.duel.inkZone.clickToSelectCard}</p>
                )}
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

            {/* Action buttons when a card is selected (only for own cards) */}
            {revealedInkCardsPlayerNumber === myPlayerNumber && selectedRevealedInkCard && (() => {
              const selectedCard = revealedInkCards.find(c => c.instanceId === selectedRevealedInkCard);
              return (
                <div className="border-b border-gray-700 pb-4 mb-4">
                  <p className="text-sm text-gray-400 mb-3">
                    {t.duel.inkZone.moveCardTo.split('{{card}}')[0]}
                    {selectedCard && (
                      <DuelCardReference
                        cardId={selectedCard.cardId}
                        fallbackName={selectedCard.name}
                        imageUrl={selectedCard.imageUrl}
                        imageUrls={selectedCard.imageUrls}
                      />
                    )}
                    {t.duel.inkZone.moveCardTo.split('{{card}}')[1] || ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToHand(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                    >
                      <Hand className="w-4 h-4" />
                      {t.duel.inkZone.hand}
                    </button>
                    <button
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToBoard(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      {t.duel.inkZone.board}
                    </button>
                    <button
                      onClick={() => {
                        const card = myState?.inkZone.find(c => c.instanceId === selectedRevealedInkCard);
                        if (card) {
                          handleMoveFromInkToDiscard(card);
                          setRevealedInkCards(prev => prev.filter(c => c.instanceId !== selectedRevealedInkCard));
                          setSelectedRevealedInkCard(null);
                        }
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      {t.duel.inkZone.discard}
                    </button>

                    {/* Deck submenu */}
                    <div className="relative">
                      <button
                        onClick={() => setShowRevealedInkDeckSubmenu(!showRevealedInkDeckSubmenu)}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                      >
                        <Layers className="w-4 h-4" />
                        {t.duel.inkZone.deck}
                        <span className={`transition-transform ${showRevealedInkDeckSubmenu ? 'rotate-90' : ''}`}>▶</span>
                      </button>
                      {showRevealedInkDeckSubmenu && (
                        <div className="absolute bottom-full left-0 mb-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px] z-10">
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
                            <ArrowUp className="w-4 h-4 text-blue-400" />
                            {t.duel.inkZone.top}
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
                            <ArrowDown className="w-4 h-4 text-orange-400" />
                            {t.duel.inkZone.bottom}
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
                            <Shuffle className="w-4 h-4 text-yellow-400" />
                            {t.duel.inkZone.shuffleIn}
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setSelectedRevealedInkCard(null);
                        setShowRevealedInkDeckSubmenu(false);
                      }}
                      className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
                    >
                      {t.duel.inkZone.cancel}
                    </button>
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
                      isSelected ? 'ring-2 ring-purple-500 ring-offset-2 ring-offset-gray-800 rounded-lg' : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOwn) {
                        setSelectedRevealedInkCard(isSelected ? null : card.instanceId);
                        setShowRevealedInkDeckSubmenu(false);
                      }
                    }}
                  >
                    {localizedImageUrl ? (
                      <div
                        className="w-full rounded-lg overflow-hidden shadow-lg relative border-2 border-gray-600 hover:border-purple-500 transition-colors"
                        style={{ paddingBottom: '88%' }}
                      >
                        <img
                          src={localizedImageUrl}
                          alt={card.name}
                          className="absolute top-0 left-0 w-full"
                          style={{
                            height: '159%',
                            objectFit: 'cover',
                            objectPosition: 'top',
                          }}
                        />
                        {/* Tapped overlay */}
                        {card.isTapped && (
                          <div className="absolute inset-0 bg-black/20" />
                        )}
                        {/* Zoom button */}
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
                      </div>
                    ) : (
                      <div
                        className="w-full bg-blue-900/50 rounded-lg flex items-center justify-center border border-blue-600 relative"
                        style={{ paddingBottom: '88%' }}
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

      {/* Turn overlay animations */}
      {showYourTurnOverlay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="animate-your-turn text-5xl sm:text-6xl md:text-7xl font-black text-emerald-400 tracking-wider
                          drop-shadow-[0_0_30px_rgba(52,211,153,0.8)]
                          [text-shadow:_0_0_40px_rgba(52,211,153,0.6),_0_0_80px_rgba(52,211,153,0.4)]">
            {t.duel.turnOverlay.yourTurn}
          </div>
        </div>
      )}

      {showOpponentTurnOverlay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="animate-opponent-turn text-4xl sm:text-5xl md:text-6xl font-bold text-purple-400 tracking-wide
                          drop-shadow-[0_0_20px_rgba(167,139,250,0.6)]
                          [text-shadow:_0_0_30px_rgba(167,139,250,0.5)]">
            {t.duel.turnOverlay.opponentTurn}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

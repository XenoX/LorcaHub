import { useMemo, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Hand,
  Play,
  Droplet,
  Trash,
  Shuffle,
  Layers,
  Eye,
  RotateCw,
  RotateCcw,
  Target,
  Tag,
  Layers2,
  Sparkle,
  LayersPlus,
  MapPin,
  MessageSquare,
  Trophy,
  Flag,
  SkipForward,
  ArrowUp,
  ArrowDown,
  Search,
  type LucideIcon,
} from 'lucide-react';

export interface ScryDestinations {
  toHand: number;
  toTop: number;
  toBottom: number;
  toInk: number;
  toDiscard: number;
  shuffled?: number;
}

export interface DuelNotification {
  id: string;
  actionType: string;
  label: string;
  imageUrl?: string;
  playerNumber?: 1 | 2;
  playerName?: string;
  timestamp: number;
  turn?: number;
  scryDestinations?: ScryDestinations;
  isSelfTarget?: boolean;
}

interface DuelNotificationBarProps {
  notifications: DuelNotification[];
  isMyTurn: boolean;
  activePlayer?: 1 | 2;
  isSpectator?: boolean;
  player1Name?: string;
  player2Name?: string;
  currentTurn?: number;
}

// Map action type to icon
const ACTION_ICONS: Record<string, LucideIcon> = {
  // Draw / Hand
  DRAW_CARD: Hand,
  MOVE_TO_HAND: Hand,
  MOVE_FROM_DISCARD_TO_HAND: Hand,
  MOVE_FROM_INK_TO_HAND: Hand,
  REVEAL_HAND: Hand,
  CHOOSE_HAND: Hand,
  // Play
  PLAY_CARD: Play,
  MOVE_FROM_DISCARD_TO_BOARD: Play,
  MOVE_FROM_INK_TO_BOARD: Play,
  // Ink
  INK_CARD: Droplet,
  INK_CARD_FROM_HAND: Droplet,
  INK_CARD_FROM_DECK: Droplet,
  INK_CARD_FROM_BOARD: Droplet,
  MOVE_FROM_DISCARD_TO_INK: Droplet,
  REVEAL_INK: Droplet,
  // Discard
  DISCARD_CARD: Trash,
  MOVE_TO_DISCARD: Trash,
  MOVE_FROM_INK_TO_DISCARD: Trash,
  // Deck
  MOVE_TO_DECK: Layers,
  MOVE_FROM_DISCARD_TO_DECK: Layers,
  MOVE_FROM_INK_TO_DECK: Layers,
  SHUFFLE_DECK: Shuffle,
  // Reveal / Scry
  REVEAL_CARD: Eye,
  REVEAL_TOP_CARD: Eye,
  REVEAL_HAND_CARD: Eye,
  SCRY: Eye,
  SCRY_COMPLETE: Eye,
  SCRY_DIG_DEEPER: Eye,
  // Tap
  TAP_CARD: RotateCw,
  UNTAP_CARD: RotateCcw,
  // Lore
  UPDATE_LORE: Sparkle,
  // Markers
  ADD_MARKER: Tag,
  REMOVE_MARKER: Tag,
  MODIFY_DAMAGE: Tag,
  // Boost
  BOOST: LayersPlus,
  BOOST_FROM_DECK: LayersPlus,
  BOOST_FROM_HAND: LayersPlus,
  BOOST_FROM_DISCARD: LayersPlus,
  BOOST_FROM_BOARD: LayersPlus,
  REVEAL_STACKED_CARD: Eye,
  // Alter
  ALTER: Layers2,
  ALTER_FROM_HAND: Layers2,
  // Location
  MOVE_TO_LOCATION: MapPin,
  LEAVE_LOCATION: MapPin,
  // Chat
  CHAT: MessageSquare,
  // Victory
  VICTORY: Trophy,
  GAME_END: Trophy,
  SURRENDER: Flag,
  // Target board
  TARGET_BOARD: Target,
  // Turn
  NEXT_TURN: SkipForward,
  // Search deck
  SEARCH_DECK_START: Search,
  SEARCH_DECK_TO_HAND: Hand,
  SEARCH_DECK_TO_HAND_REVEALED: Hand,
  SEARCH_DECK_TO_BOARD: Play,
  SEARCH_DECK_TO_INK: Droplet,
  SEARCH_DECK_TO_INK_HIDDEN: Droplet,
  SEARCH_DECK_TO_DISCARD: Trash,
  // Generic
  INFO: MessageSquare,
};

// Map action type to color
const ACTION_COLORS: Record<string, string> = {
  // Draw / Hand - Blue
  DRAW_CARD: 'text-blue-400',
  MOVE_TO_HAND: 'text-blue-400',
  MOVE_FROM_DISCARD_TO_HAND: 'text-blue-400',
  MOVE_FROM_INK_TO_HAND: 'text-blue-400',
  REVEAL_HAND: 'text-blue-400',
  CHOOSE_HAND: 'text-blue-400',
  // Play - Green
  PLAY_CARD: 'text-green-400',
  MOVE_FROM_DISCARD_TO_BOARD: 'text-green-400',
  MOVE_FROM_INK_TO_BOARD: 'text-green-400',
  // Ink - Cyan
  INK_CARD: 'text-cyan-400',
  INK_CARD_FROM_HAND: 'text-cyan-400',
  INK_CARD_FROM_DECK: 'text-cyan-400',
  INK_CARD_FROM_BOARD: 'text-cyan-400',
  MOVE_FROM_DISCARD_TO_INK: 'text-cyan-400',
  REVEAL_INK: 'text-cyan-400',
  // Discard - Red
  DISCARD_CARD: 'text-red-400',
  MOVE_TO_DISCARD: 'text-red-400',
  MOVE_FROM_INK_TO_DISCARD: 'text-red-400',
  // Deck - Purple
  MOVE_TO_DECK: 'text-purple-400',
  MOVE_FROM_DISCARD_TO_DECK: 'text-purple-400',
  MOVE_FROM_INK_TO_DECK: 'text-purple-400',
  SHUFFLE_DECK: 'text-gray-400',
  // Reveal - Yellow, Scry - Purple
  REVEAL_CARD: 'text-yellow-400',
  REVEAL_TOP_CARD: 'text-yellow-400',
  REVEAL_HAND_CARD: 'text-yellow-400',
  SCRY: 'text-purple-400',
  SCRY_COMPLETE: 'text-purple-400',
  SCRY_DIG_DEEPER: 'text-purple-400',
  // Tap - Yellow / Untap - Green
  TAP_CARD: 'text-yellow-400',
  UNTAP_CARD: 'text-green-400',
  // Lore - Amber
  UPDATE_LORE: 'text-amber-400',
  // Markers - Orange
  ADD_MARKER: 'text-orange-400',
  REMOVE_MARKER: 'text-orange-400',
  MODIFY_DAMAGE: 'text-red-400',
  // Boost - Green
  BOOST: 'text-green-400',
  BOOST_FROM_DECK: 'text-green-400',
  BOOST_FROM_HAND: 'text-green-400',
  BOOST_FROM_DISCARD: 'text-green-400',
  BOOST_FROM_BOARD: 'text-green-400',
  REVEAL_STACKED_CARD: 'text-amber-400',
  // Alter - Green
  ALTER: 'text-green-400',
  ALTER_FROM_HAND: 'text-green-400',
  // Location - Purple
  MOVE_TO_LOCATION: 'text-purple-400',
  LEAVE_LOCATION: 'text-purple-400',
  // Chat - Gray
  CHAT: 'text-gray-300',
  // Victory - Green
  VICTORY: 'text-green-500',
  GAME_END: 'text-green-500',
  SURRENDER: 'text-red-500',
  // Target board - Orange
  TARGET_BOARD: 'text-orange-400',
  // Turn - White
  NEXT_TURN: 'text-white',
  // Search deck - Various colors matching actions
  SEARCH_DECK_START: 'text-amber-400',
  SEARCH_DECK_TO_HAND: 'text-blue-400',
  SEARCH_DECK_TO_HAND_REVEALED: 'text-amber-400',
  SEARCH_DECK_TO_BOARD: 'text-green-400',
  SEARCH_DECK_TO_INK: 'text-cyan-400',
  SEARCH_DECK_TO_INK_HIDDEN: 'text-orange-400',
  SEARCH_DECK_TO_DISCARD: 'text-red-400',
  // Generic
  INFO: 'text-gray-400',
};

// Hook to get responsive max visible count based on screen width
function useResponsiveMaxVisible() {
  const [maxVisible, setMaxVisible] = useState(3);

  useEffect(() => {
    const updateMaxVisible = () => {
      const width = window.innerWidth;
      if (width >= 1536) {
        setMaxVisible(12); // 2xl
      } else if (width >= 1280) {
        setMaxVisible(10); // xl
      } else if (width >= 1024) {
        setMaxVisible(8); // lg
      } else if (width >= 768) {
        setMaxVisible(6); // md
      } else {
        setMaxVisible(4); // mobile
      }
    };

    updateMaxVisible();
    window.addEventListener('resize', updateMaxVisible);
    return () => window.removeEventListener('resize', updateMaxVisible);
  }, []);

  return maxVisible;
}

// Hook to detect tall screens (height >= 1024px)
function useTallScreen() {
  const [isTall, setIsTall] = useState(false);

  useEffect(() => {
    const updateIsTall = () => {
      setIsTall(window.innerHeight >= 1024);
    };

    updateIsTall();
    window.addEventListener('resize', updateIsTall);
    return () => window.removeEventListener('resize', updateIsTall);
  }, []);

  return isTall;
}

// Hook to detect touch device
function useIsTouchDevice() {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);
}

// Card image thumbnail with portal-based hover preview
function CardImagePreview({ imageUrl, isTall, isTouchDevice }: { imageUrl: string; isTall: boolean; isTouchDevice: boolean }) {
  const [isHovered, setIsHovered] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const thumbnailRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (isTouchDevice) return;
    if (thumbnailRef.current) {
      const rect = thumbnailRef.current.getBoundingClientRect();
      // Position the preview above the thumbnail, centered
      setPosition({
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <>
      <div
        ref={thumbnailRef}
        className={`${isTall ? 'w-7 h-7' : 'w-5 h-5'} rounded overflow-hidden flex-shrink-0`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <img
          src={imageUrl}
          alt=""
          style={{
            width: '100%',
            marginTop: '-5%'
          }}
        />
      </div>
      {/* Hover preview for desktop */}
      {isHovered && !isTouchDevice && createPortal(
        <div
          className="fixed pointer-events-none z-[9999] animate-fade-in-fast"
          style={{
            left: position.x,
            top: position.y,
            transform: 'translate(-50%, -100%) translateY(-8px)',
          }}
        >
          <img
            src={imageUrl}
            alt=""
            className="w-72 rounded-lg shadow-2xl border border-gray-600"
          />
        </div>,
        document.body
      )}
    </>
  );
}

// Individual notification item with touch zoom support
function NotificationItem({
  notification,
  index,
  maxVisible,
  isTall,
  currentTurn,
  notificationRefs,
}: {
  notification: DuelNotification;
  index: number;
  maxVisible: number;
  isTall: boolean;
  currentTurn?: number;
  notificationRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
}) {
  const [showZoom, setShowZoom] = useState(false);
  const isTouchDevice = useIsTouchDevice();
  const { t } = useLanguage();

  const Icon = ACTION_ICONS[notification.actionType] || MessageSquare;
  // Use red for damage markers (ADD_MARKER with label starting with "+")
  // Use cyan for self-targeting
  const iconColor = notification.actionType === 'ADD_MARKER' && notification.label.startsWith('+')
    ? 'text-red-400'
    : notification.actionType === 'TARGET_BOARD' && notification.isSelfTarget
    ? 'text-cyan-400'
    : (ACTION_COLORS[notification.actionType] || 'text-gray-400');

  // Check if this is the "exiting" notification (beyond maxVisible)
  const isExiting = index >= maxVisible;

  // Determine if notification has a visible image
  const hasVisibleImage = notification.imageUrl && !(
    notification.actionType === 'SEARCH_DECK_TO_INK' &&
    notification.turn !== undefined &&
    currentTurn !== undefined &&
    notification.turn !== currentTurn
  );

  const handleClick = () => {
    if (isTouchDevice && hasVisibleImage) {
      setShowZoom(true);
    }
  };

  // Special styling for NEXT_TURN notification
  const isNextTurn = notification.actionType === 'NEXT_TURN';

  return (
    <>
      <div
        key={notification.id}
        ref={(el) => {
          if (el) {
            notificationRefs.current.set(notification.id, el);
          } else {
            notificationRefs.current.delete(notification.id);
          }
        }}
        className={`flex items-center ${isTall ? 'h-8 gap-2 px-3 text-base' : 'h-6 gap-1.5 px-2 text-sm'} rounded
          whitespace-nowrap
          ${isNextTurn
            ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 border-2 border-emerald-500/50 shadow-[0_0_8px_rgba(52,211,153,0.3)] font-bold'
            : `border-l-2 ${index === 0 ? 'bg-gray-700/80' : 'bg-gray-800/60'} ${notification.playerNumber === 1 ? 'border-l-amber-400' : 'border-l-blue-400'}`
          }
          ${isExiting ? 'absolute pointer-events-none' : ''}
          ${isTouchDevice && hasVisibleImage ? 'cursor-pointer active:bg-gray-600/80' : ''}`}
        style={{
          opacity: isExiting ? 0 : 1,
          transition: 'transform 500ms ease-out, opacity 500ms ease-out',
        }}
        onClick={handleClick}
      >
        {/* Action icon - special handling for color markers and scry complete */}
        {notification.actionType === 'ADD_COLOR_MARKER' ? (
          <div
            className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} rounded-full flex-shrink-0`}
            style={{ backgroundColor: notification.label }}
          />
        ) : notification.actionType === 'SCRY_DIG_DEEPER' ? (
          <>
            <Eye className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 text-purple-400`} />
            <span className="text-purple-400 font-bold">+1</span>
          </>
        ) : notification.actionType === 'SCRY_COMPLETE' && notification.scryDestinations ? (
          <>
            <Eye className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 text-purple-400`} />
            {notification.scryDestinations.toHand > 0 && (
              <span className="flex items-center gap-0.5 text-blue-400">
                <Hand className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.toHand}</span>
              </span>
            )}
            {notification.scryDestinations.toTop > 0 && (
              <span className="flex items-center gap-0.5 text-purple-400">
                <ArrowUp className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.toTop}</span>
              </span>
            )}
            {notification.scryDestinations.toBottom > 0 && (
              <span className="flex items-center gap-0.5 text-purple-400">
                <ArrowDown className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.toBottom}</span>
              </span>
            )}
            {(notification.scryDestinations.shuffled ?? 0) > 0 && (
              <span className="flex items-center gap-0.5 text-purple-400">
                <Shuffle className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.shuffled}</span>
              </span>
            )}
            {notification.scryDestinations.toInk > 0 && (
              <span className="flex items-center gap-0.5 text-cyan-400">
                <Droplet className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.toInk}</span>
              </span>
            )}
            {notification.scryDestinations.toDiscard > 0 && (
              <span className="flex items-center gap-0.5 text-red-400">
                <Trash className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'}`} />
                <span className="text-white">{notification.scryDestinations.toDiscard}</span>
              </span>
            )}
          </>
        ) : isNextTurn ? (
          <>
            <Icon className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 text-white`} />
            <span className="text-white">Tour {notification.label}</span>
          </>
        ) : notification.actionType === 'DRAW_CARD' ? (
          <>
            <Icon className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 ${iconColor}`} />
            <span className="text-white">{t.duel.notificationLabels.draw} {notification.label}</span>
          </>
        ) : notification.id.startsWith('ink-action-') ? (
          <>
            <Icon className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 ${iconColor}`} />
            <Droplet className={`${isTall ? 'w-4 h-4' : 'w-3 h-3'} text-cyan-400`} />
            <span className="text-white">{notification.label}</span>
          </>
        ) : (
          <>
            <Icon className={`${isTall ? 'w-5 h-5' : 'w-4 h-4'} flex-shrink-0 ${iconColor}`} />
            {/* Label */}
            {notification.label && <span className="text-white">{notification.label}</span>}
          </>
        )}

        {/* Card image with hover preview */}
        {hasVisibleImage && (
          <CardImagePreview imageUrl={notification.imageUrl!} isTall={isTall} isTouchDevice={isTouchDevice} />
        )}
      </div>

      {/* Zoom modal for touch devices */}
      {showZoom && notification.imageUrl && createPortal(
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
          onClick={() => setShowZoom(false)}
        >
          <img
            src={notification.imageUrl}
            alt=""
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>,
        document.body
      )}
    </>
  );
}

export function DuelNotificationBar({
  notifications,
  isMyTurn,
  activePlayer = 1,
  isSpectator = false,
  player1Name = 'Player 1',
  player2Name = 'Player 2',
  currentTurn,
}: DuelNotificationBarProps) {
  const { t } = useLanguage();

  // Get active player color and name
  const activePlayerColor = activePlayer === 1 ? 'text-amber-400' : 'text-blue-400';
  const activePlayerName = activePlayer === 1 ? player1Name : player2Name;
  const maxVisible = useResponsiveMaxVisible();
  const isTall = useTallScreen();
  const containerRef = useRef<HTMLDivElement>(null);
  const notificationRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevPositions = useRef<Map<string, number>>(new Map());

  // Get one extra notification for smooth exit animation
  const visibleNotifications = useMemo(
    () => notifications.slice(0, maxVisible + 1),
    [notifications, maxVisible]
  );

  // FLIP animation effect
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Calculate and apply FLIP transforms
    notificationRefs.current.forEach((element, id) => {
      const currentRect = element.getBoundingClientRect();
      const currentX = currentRect.left;
      const prevX = prevPositions.current.get(id);

      if (prevX !== undefined && prevX !== currentX) {
        // Calculate the difference and apply inverse transform
        const deltaX = prevX - currentX;

        // Apply instant transform to previous position
        element.style.transition = 'none';
        element.style.transform = `translateX(${deltaX}px)`;

        // Force reflow
        element.offsetHeight;

        // Animate to final position
        element.style.transition = 'transform 500ms ease-out, opacity 500ms ease-out';
        element.style.transform = 'translateX(0)';
      }

      // Store current position for next update
      prevPositions.current.set(id, currentX);
    });

    // Clean up old positions
    const currentIds = new Set(visibleNotifications.map(n => n.id));
    prevPositions.current.forEach((_, id) => {
      if (!currentIds.has(id)) {
        prevPositions.current.delete(id);
      }
    });
  }, [visibleNotifications]);

  // For spectators: player 1 (host) is at top, player 2 (guest) is at bottom
  // Green bar should be on the side of the active player
  const isBottomPlayerTurn = isSpectator ? activePlayer === 2 : isMyTurn;

  return (
    <div className="relative w-full z-0">
      {/* Gradient glow extending towards active player's area */}
      <div
        className={`absolute left-0 right-0 h-6 pointer-events-none transition-all duration-500 z-10 ${
          isBottomPlayerTurn
            ? 'top-full bg-gradient-to-b from-emerald-500/30 to-transparent'
            : 'bottom-full bg-gradient-to-t from-emerald-500/30 to-transparent'
        }`}
      />
      <div
        ref={containerRef}
        className={`${isTall ? 'h-12 gap-2' : 'h-10 gap-1.5'} flex flex-wrap items-start justify-center px-4 py-1.5 relative overflow-hidden w-full min-w-0
          border-t-2 border-b-2 transition-all duration-500
          ${isBottomPlayerTurn
            ? 'border-t-gray-700 border-b-emerald-500 shadow-[0_2px_15px_rgba(52,211,153,0.5)]'
            : 'border-t-emerald-500 border-b-gray-700 shadow-[0_-2px_15px_rgba(52,211,153,0.5)]'
          }`}
      >
        {notifications.length === 0 ? (
        <span className={`${isTall ? 'text-sm' : 'text-xs'} transition-colors duration-500 ${activePlayerColor} opacity-80 self-center`}>
          {isSpectator
            ? `— ${t.duel.notificationBar?.turnOf?.replace('{{player}}', activePlayerName) || `Tour de ${activePlayerName}`} —`
            : isMyTurn
              ? `— ${t.duel.turnOverlay.yourTurn} —`
              : `— ${t.duel.turnOverlay.opponentTurn} —`
          }
        </span>
      ) : (
        visibleNotifications.map((notification, index) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            index={index}
            maxVisible={maxVisible}
            isTall={isTall}
            currentTurn={currentTurn}
            notificationRefs={notificationRefs}
          />
        ))
      )}
      </div>
    </div>
  );
}

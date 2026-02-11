import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame } from '../../types/duel.types';
import { CardType } from '../../types/card.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { useIsTouchDevice } from '../../hooks/useInputMethod';
import { getLocalizedImageUrl, getCardName } from '../../utils/cardImageUtils';
import {
  RotateCw,
  RotateCcw,
  Trash,
  Minus,
  Tag,
  ZoomIn,
  Droplet,
  Hand,
  Layers,
  Layers2,
  LayersPlus,
  Eye,
  ArrowUp,
  ArrowDown,
  Shuffle,
  MapPin,
  XCircle,
  Target,
} from 'lucide-react';

interface DuelCardProps {
  card: CardInGame;
  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge' | 'fill';
  cropped?: boolean;
  hideLore?: boolean;
  isLocation?: boolean;
  rotateOnZoom?: boolean; // Rotate card 90° when zoomed (auto-detected from card type if not provided)
  tapRotation?: number; // Rotation angle when tapped (default: 90)
  onClick?: (e?: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  showActions?: boolean;
  isOpponent?: boolean;
  disableZoom?: boolean;
  hideZoomButton?: boolean;
  zoomIconPosition?: 'left' | 'right';
  onTap?: () => void;
  onDiscard?: () => void;
  onMoveToInk?: () => void;
  onReturnToHand?: () => void;
  onMoveToDeck?: (position: 'top' | 'bottom' | 'shuffle') => void;
  onAddMarker?: () => void;
  onEditDamage?: () => void;
  onRemoveMarker?: (markerId: string) => void;
  onBoostFromDeck?: () => void;
  onBoostFromHand?: () => void;
  onBoostFromDiscard?: () => void;
  onBoostFromBoard?: () => void;
  onViewStackedCards?: () => void;
  onAlter?: () => void;
  onTarget?: () => void;
  // Location-related props
  locationCards?: CardInGame[];
  onMoveToLocation?: (locationCard: CardInGame) => void;
  onLeaveLocation?: () => void;
}

export const DuelCard = React.memo(function DuelCard({
  card,
  size = 'medium',
  cropped = false,
  hideLore = false,
  isLocation: isLocationProp,
  rotateOnZoom: rotateOnZoomProp,
  tapRotation = 90,
  onClick,
  onContextMenu,
  showActions = false,
  isOpponent = false,
  disableZoom = false,
  hideZoomButton = false,
  zoomIconPosition = 'right',
  onTap,
  onDiscard,
  onMoveToInk,
  onReturnToHand,
  onMoveToDeck,
  onAddMarker,
  onEditDamage,
  onRemoveMarker,
  onBoostFromDeck,
  onBoostFromHand,
  onBoostFromDiscard,
  onBoostFromBoard,
  onViewStackedCards,
  onAlter,
  onTarget,
  locationCards,
  onMoveToLocation,
  onLeaveLocation,
}: DuelCardProps) {
  // Auto-detect location from card type if not explicitly provided
  const isLocation = isLocationProp ?? card.card.type === CardType.LOCATION;
  // Auto-detect rotation on zoom from card type if not explicitly provided
  const rotateOnZoom = rotateOnZoomProp ?? card.card.type === CardType.LOCATION;
  const { t, language } = useLanguage();
  const isTouchDevice = useIsTouchDevice();
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [showDeckSubmenu, setShowDeckSubmenu] = useState(false);
  const [showBoostSubmenu, setShowBoostSubmenu] = useState(false);
  const [showLocationSubmenu, setShowLocationSubmenu] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get localized image URL based on user's language
  const imageUrl = useMemo(
    () => getLocalizedImageUrl(card.card, language),
    [card.card, language]
  );

  useEffect(() => {
    if (showZoom) {
      setZoomPosition({ x: 0, y: 0 });
    }
  }, [showZoom]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: zoomPosition.x,
      initialY: zoomPosition.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragRef.current) return;
    const deltaX = e.clientX - dragRef.current.startX;
    const deltaY = e.clientY - dragRef.current.startY;
    setZoomPosition({
      x: dragRef.current.initialX + deltaX,
      y: dragRef.current.initialY + deltaY,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const sizeClasses = {
    xsmall: 'w-12',
    small: 'w-16',
    medium: 'w-28',
    large: 'w-36',
    xlarge: 'w-48',
    xxlarge: 'w-56',
    fill: 'w-full',
  };

  // Long press handlers for touch context menu
  const openMenuFromElement = useCallback((el: HTMLElement) => {
    if (!isOpponent && showActions) {
      const menuWidth = 176;
      const cardRect = el.getBoundingClientRect();
      let x = cardRect.right + 4;
      const bottom = window.innerHeight - cardRect.bottom;

      if (x + menuWidth > window.innerWidth) {
        x = cardRect.left - menuWidth - 4;
      }
      if (x < 10) {
        x = 10;
      }

      setShowDeckSubmenu(false);
      setShowBoostSubmenu(false);
      setShowLocationSubmenu(false);
      setMenuPosition({ x, y: bottom });
      setShowMenu(true);
    }
  }, [isOpponent, showActions]);

  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isTouchDevice || isOpponent || !showActions) return;
    const el = e.currentTarget as HTMLElement;
    longPressTimerRef.current = setTimeout(() => {
      openMenuFromElement(el);
    }, 400);
  }, [isTouchDevice, isOpponent, showActions, openMenuFromElement]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Aspect ratio: cropped shows ~63% of card, full card uses natural card ratio
  const aspectRatio = cropped ? '88%' : undefined;

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isOpponent && showActions) {
      const menuWidth = 176; // w-44 = 11rem = 176px

      // Position menu at bottom-right of the card element (menu opens upward)
      const cardRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      let x = cardRect.right + 4;
      let bottom = window.innerHeight - cardRect.bottom; // Distance from bottom of viewport

      // Adjust if menu would go off right edge - show on left side of card
      if (x + menuWidth > window.innerWidth) {
        x = cardRect.left - menuWidth - 4;
      }
      // Also adjust if menu would go off left edge
      if (x < 10) {
        x = 10;
      }

      // Check if menu would go off top edge
      if (bottom > window.innerHeight - 50) {
        bottom = window.innerHeight - 50;
      }

      // Reset submenus
      setShowDeckSubmenu(false);
      setShowBoostSubmenu(false);
      setShowLocationSubmenu(false);

      // Always open menu at new position (store bottom instead of top)
      setMenuPosition({ x, y: bottom });
      setShowMenu(true);
    }
    onContextMenu?.(e);
  };

  // Calculate total damage
  const totalDamage = card.markers?.filter(m => m.type === 'damage').reduce((sum, m) => sum + (typeof m.value === 'number' ? m.value : 0), 0) || 0;

  // Stacked cards count
  const stackedCount = card.stackedCards?.length || 0;

  // Check if this card is a character (can move to locations)
  const isCharacter = card.card.type === CardType.CHARACTER;
  const isItem = card.card.type === CardType.ITEM;

  // Get current location marker (if the character is at a location)
  const locationMarker = card.markers?.find(m => m.type === 'location');

  // Location card: display horizontally with max height of 92px
  // Card aspect ratio is 2.5:3.5, rotated 90° becomes 3.5:2.5 = 1.4:1
  // For 92px height, width = 92 * 1.4 = ~129px

  // Common overlays for both card types
  const cardOverlays = (
    <>
      {/* Damage overlay - "wound" style - clickable to edit */}
      {totalDamage > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); onEditDamage?.(); }}
          className={`absolute right-0 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 group/damage ${
            size === 'small' || size === 'medium'
              ? 'top-4'
              : size === 'large'
              ? 'top-6'
              : 'top-8'
          }`}
        >
          {/* Crack/wound background */}
          <div className="relative">
            {/* Main wound shape */}
            <div
              className={`flex items-center justify-center ${
                size === 'small' || size === 'medium'
                  ? 'w-8 h-8'
                  : size === 'large'
                  ? 'w-10 h-10'
                  : 'w-12 h-12'
              }`}
              style={{
                background: 'linear-gradient(135deg, #dc2626 0%, #7f1d1d 50%, #450a0a 100%)',
                clipPath: 'polygon(50% 0%, 65% 15%, 100% 15%, 85% 40%, 100% 65%, 75% 65%, 50% 100%, 25% 65%, 0% 65%, 15% 40%, 0% 15%, 35% 15%)',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
              }}
            >
              <span
                className={`text-white font-black drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] ${
                  size === 'small' || size === 'medium'
                    ? 'text-sm'
                    : size === 'large'
                    ? 'text-base'
                    : 'text-lg'
                }`}
                style={{ textShadow: '0 0 4px #000, 0 0 8px #dc2626', marginTop: '-4px' }}
              >
                {totalDamage}
              </span>
            </div>
            {/* Glow effect on hover */}
            <div className="absolute inset-0 opacity-0 group-hover/damage:opacity-100 transition-opacity"
              style={{
                background: 'radial-gradient(circle, rgba(239,68,68,0.4) 0%, transparent 70%)',
              }}
            />
          </div>
        </button>
      )}

      {/* Color markers */}
      {card.markers?.filter(m => m.type === 'color').map((marker, i) => (
        <div
          key={marker.id}
          className="absolute bottom-1 w-4 h-4 rounded-full border-2 border-white shadow"
          style={{
            backgroundColor: marker.value as string,
            left: `${4 + i * 18}px`,
          }}
        />
      ))}

      {/* Stacked cards indicator */}
      {stackedCount > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); onViewStackedCards?.(); }}
          className={`absolute left-1/2 -translate-x-1/2 bg-cyan-600 hover:bg-cyan-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg z-10 cursor-pointer transition-colors ${
            // Lower position for own Location and Item cards
            !isOpponent && (isLocation || isItem)
              ? 'top-1/3 w-6 h-6 text-xs'
              : size === 'small' || size === 'medium'
              ? 'top-1 w-6 h-6 text-xs'
              : size === 'large'
              ? 'top-1.5 w-8 h-8 text-sm'
              : 'top-2 w-10 h-10 text-base'
          }`}
          title={t.duel.card.stackedCardsCount.replace('{{count}}', stackedCount.toString())}
        >
          <LayersPlus className={`mr-0.5 ${
            size === 'small' || size === 'medium'
              ? 'w-3 h-3'
              : size === 'large'
              ? 'w-4 h-4'
              : 'w-5 h-5'
          }`} />
          {stackedCount}
        </button>
      )}

      {/* Lore indicator for cropped cards */}
      {cropped && !isLocation && !hideLore && card.card.lore != null && card.card.lore > 0 && (
        <div className="absolute right-1 top-1/2 -translate-y-1/2 bg-yellow-500 rounded-full w-6 h-6 flex items-center justify-center text-black font-bold text-sm shadow-lg border-2 border-yellow-300 z-10">
          {card.card.lore}
        </div>
      )}

      {/* Zoom button - smaller for small/medium cards, hidden on touch */}
      {!hideZoomButton && !isTouchDevice && (
        <button
          onClick={(e) => { e.stopPropagation(); setShowZoom(true); }}
          className={`absolute ${size === 'small' || size === 'medium' ? 'bottom-1 p-1' : 'bottom-1.5 p-1.5'} ${zoomIconPosition === 'left' ? (size === 'small' || size === 'medium' ? 'left-1' : 'left-1.5') : (size === 'small' || size === 'medium' ? 'right-1' : 'right-1.5')} bg-black/60 hover:bg-black/80 rounded opacity-0 group-hover:opacity-100 transition-opacity`}
          title={t.duel.card.viewCard}
        >
          <ZoomIn className={`${size === 'small' || size === 'medium' ? 'w-3 h-3' : 'w-5 h-5'} text-white`} />
        </button>
      )}
    </>
  );

  return (
    <div className="relative group">
      {isLocation ? (
        // Location card: fixed height, image displayed in full
        <div
          className={`relative rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
            card.isRevealed ? 'border-yellow-500' : card.locationColor ? '' : isTouchDevice ? 'border-gray-600' : 'border-gray-600 hover:border-purple-500'
          }`}
          style={{
            height: '92px',
            width: '129px',
            ...(card.locationColor ? {
              borderColor: card.locationColor,
              boxShadow: `0 0 10px ${card.locationColor}40`,
            } : {}),
          }}
          onClick={isOpponent && !disableZoom ? () => setShowZoom(true) : onClick}
          onContextMenu={handleContextMenu}
          onMouseDown={isTouchDevice ? handleTouchStart : undefined}
          onMouseUp={isTouchDevice ? handleTouchEnd : undefined}
          onTouchStart={isTouchDevice ? handleTouchStart : undefined}
          onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
          onTouchMove={isTouchDevice ? handleTouchEnd : undefined}
        >
          <img
            src={imageUrl}
            alt={card.card.fullName || card.card.name}
            className="absolute"
            style={{
              height: '129px',
              width: '92px',
              objectFit: 'contain',
              transformOrigin: 'top left',
              transform: 'rotate(90deg) translateY(-100%)',
            }}
          />
          {cardOverlays}
        </div>
      ) : (
        // Regular card
        <div
          className={`${sizeClasses[size]} relative rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${card.isRevealed ? 'border-yellow-500' : isTouchDevice ? 'border-gray-600' : 'border-gray-600 hover:border-purple-500'}`}
          style={{
            ...(aspectRatio ? { paddingTop: aspectRatio } : {}),
            ...(card.isTapped ? { transform: `rotate(${tapRotation}deg)`, transformOrigin: 'center' } : {}),
          }}
          onClick={isOpponent && !disableZoom ? () => setShowZoom(true) : onClick}
          onContextMenu={handleContextMenu}
          onMouseDown={isTouchDevice ? handleTouchStart : undefined}
          onMouseUp={isTouchDevice ? handleTouchEnd : undefined}
          onTouchStart={isTouchDevice ? handleTouchStart : undefined}
          onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
          onTouchMove={isTouchDevice ? handleTouchEnd : undefined}
        >
          <img
            src={imageUrl}
            alt={card.card.fullName || card.card.name}
            className={cropped ? "absolute top-0 left-0 w-full" : "w-full h-auto"}
            style={cropped ? {
              height: '159%',
              objectFit: 'cover',
              objectPosition: 'top',
            } : undefined}
          />
          {cardOverlays}
        </div>
      )}

      {/* Context menu - rendered via portal to escape overflow constraints */}
      {showMenu && !isOpponent && createPortal(
        <>
          {/* Click outside to close menu */}
          <div
            className="fixed inset-0 z-[10000]"
            onClick={() => { setShowMenu(false); setShowDeckSubmenu(false); setShowBoostSubmenu(false); setShowLocationSubmenu(false); }}
            onContextMenu={(e) => { e.preventDefault(); setShowMenu(false); setShowDeckSubmenu(false); setShowBoostSubmenu(false); setShowLocationSubmenu(false); }}
          />
          <div
            className="fixed bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[10001] w-44 flex flex-col-reverse"
            style={{ left: menuPosition.x, bottom: menuPosition.y }}
          >
            {/* Target */}
            {onTarget && (
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTarget(); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 rounded-b-lg"
              >
                <Target className="w-4 h-4 text-cyan-400" />
                {t.duel.card.target || 'Target'}
              </button>
            )}
            {/* Tap/Untap - not available for locations */}
            {!isLocation && (
              <button
                onClick={() => { onTap?.(); setShowMenu(false); }}
                className={`w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 ${!onTarget ? 'rounded-b-lg' : ''}`}
              >
                {card.isTapped ? (
                  <RotateCcw className="w-4 h-4 text-green-400" />
                ) : (
                  <RotateCw className="w-4 h-4 text-yellow-400" />
                )}
                {card.isTapped ? t.duel.card.untap : t.duel.card.tap}
              </button>
            )}
            <button
              onClick={() => { onReturnToHand?.(); setShowMenu(false); }}
              className={`w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 ${isLocation && !onTarget ? 'rounded-b-lg' : ''}`}
            >
              <Hand className="w-4 h-4 text-blue-400" />
              {t.duel.card.returnToHand}
            </button>
            <button
              onClick={() => { onMoveToInk?.(); setShowMenu(false); }}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Droplet className="w-4 h-4 text-cyan-400" />
              {t.duel.card.moveToInk}
            </button>
            <div className="relative">
              <button
                onClick={() => { setShowDeckSubmenu(!showDeckSubmenu); setShowBoostSubmenu(false); setShowLocationSubmenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
              >
                <Layers className="w-4 h-4 text-purple-400" />
                {t.duel.card.moveToDeck}
                <span className="ml-auto text-gray-500">▶</span>
              </button>
              {showDeckSubmenu && (
                <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[10002] w-32">
                  <button
                    onClick={() => { onMoveToDeck?.('top'); setShowMenu(false); setShowDeckSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-t-lg flex items-center gap-2"
                  >
                    <ArrowUp className="w-4 h-4 text-purple-400" />
                    {t.duel.card.top}
                  </button>
                  <button
                    onClick={() => { onMoveToDeck?.('shuffle'); setShowMenu(false); setShowDeckSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Shuffle className="w-4 h-4 text-purple-400" />
                    {t.duel.card.shuffleIn}
                  </button>
                  <button
                    onClick={() => { onMoveToDeck?.('bottom'); setShowMenu(false); setShowDeckSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-b-lg flex items-center gap-2"
                  >
                    <ArrowDown className="w-4 h-4 text-purple-400" />
                    {t.duel.card.bottom}
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => { onAddMarker?.(); setShowMenu(false); }}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Tag className="w-4 h-4 text-orange-400" />
              {t.duel.card.addMarker}
            </button>
            <button
              onClick={() => { onAlter?.(); setShowMenu(false); }}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Layers2 className="w-4 h-4 text-green-400" />
              {t.duel.card.alter}
            </button>
            <div className="relative">
              <button
                onClick={() => { setShowBoostSubmenu(!showBoostSubmenu); setShowDeckSubmenu(false); setShowLocationSubmenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
              >
                <LayersPlus className="w-4 h-4 text-green-400" />
                {t.duel.card.boost}
                <span className="ml-auto text-gray-500">▶</span>
              </button>
              {showBoostSubmenu && (
                <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[10002] w-44">
                  <button
                    onClick={() => { onBoostFromDeck?.(); setShowMenu(false); setShowBoostSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 rounded-t-lg"
                  >
                    <LayersPlus className="w-4 h-4 text-green-400" />
                    {t.duel.card.boostFromDeck}
                  </button>
                  <button
                    onClick={() => { onBoostFromHand?.(); setShowMenu(false); setShowBoostSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <LayersPlus className="w-4 h-4 text-green-400" />
                    {t.duel.card.boostFromHand}
                  </button>
                  <button
                    onClick={() => { onBoostFromDiscard?.(); setShowMenu(false); setShowBoostSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <LayersPlus className="w-4 h-4 text-green-400" />
                    {t.duel.card.boostFromDiscard}
                  </button>
                  <button
                    onClick={() => { onBoostFromBoard?.(); setShowMenu(false); setShowBoostSubmenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 rounded-b-lg"
                  >
                    <LayersPlus className="w-4 h-4 text-green-400" />
                    {t.duel.card.boostFromBoard}
                  </button>
                </div>
              )}
            </div>
            {stackedCount > 0 && (
              <button
                onClick={() => { onViewStackedCards?.(); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
              >
                <Eye className="w-4 h-4 text-cyan-400" />
                {t.duel.card.viewStackedCards} ({stackedCount})
              </button>
            )}
            {/* Move to Location menu - only for character cards */}
            {isCharacter && (
              <div className="relative">
                <button
                  onClick={() => { setShowLocationSubmenu(!showLocationSubmenu); setShowDeckSubmenu(false); setShowBoostSubmenu(false); }}
                  disabled={!locationCards || locationCards.length === 0}
                  className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${
                    !locationCards || locationCards.length === 0
                      ? 'text-gray-500 cursor-not-allowed'
                      : 'text-white hover:bg-gray-700'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-green-400" />
                  {t.duel.card.moveToLocation}
                  <span className="ml-auto text-gray-500">▶</span>
                </button>
                {showLocationSubmenu && locationCards && locationCards.length > 0 && (
                  <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[10002] w-48">
                    {/* Leave current location option */}
                    {locationMarker && (
                      <button
                        onClick={() => { onLeaveLocation?.(); setShowMenu(false); setShowLocationSubmenu(false); }}
                        className="w-full px-3 py-2 text-left text-sm text-orange-400 hover:bg-gray-700 flex items-center gap-2 rounded-t-lg border-b border-gray-700"
                      >
                        <XCircle className="w-4 h-4" />
                        {t.duel.card.leaveLocation}
                      </button>
                    )}
                    {/* List of available locations */}
                    {locationCards.map((loc, index) => (
                      <button
                        key={loc.instanceId}
                        onClick={() => { onMoveToLocation?.(loc); setShowMenu(false); setShowLocationSubmenu(false); }}
                        className={`w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 ${
                          index === 0 && !locationMarker ? 'rounded-t-lg' : ''
                        } ${index === locationCards.length - 1 ? 'rounded-b-lg' : ''}`}
                      >
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: loc.locationColor || '#888' }}
                        />
                        <span className="truncate">{getCardName(loc, language)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {card.markers && card.markers.length > 0 && (
              <div className="border-b border-gray-700">
                <span className="px-3 py-1 text-xs text-gray-500 block">{t.duel.card.removeMarker}</span>
                {card.markers.map((marker) => (
                  <button
                    key={marker.id}
                    onClick={() => { onRemoveMarker?.(marker.id); setShowMenu(false); }}
                    className="w-full px-3 py-1 text-left text-xs text-red-400 hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Minus className="w-3 h-3" />
                    {marker.type === 'damage' ? (
                      t.duel.card.damageMarker.replace('{{value}}', String(marker.value))
                    ) : marker.type === 'color' && typeof marker.value === 'string' && marker.value.startsWith('#') ? (
                      <span style={{ color: marker.value }}>color</span>
                    ) : (
                      String(marker.value)
                    )}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => { onDiscard?.(); setShowMenu(false); }}
              className={`w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-gray-700 flex items-center gap-2 border-b border-gray-700 ${isTouchDevice ? '' : 'rounded-t-lg'}`}
            >
              <Trash className="w-4 h-4" />
              {t.duel.card.discard}
            </button>
            {isTouchDevice && (
              <button
                onClick={() => { setShowZoom(true); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 border-b border-gray-700 rounded-t-lg"
              >
                <ZoomIn className="w-4 h-4 text-purple-400" />
                {t.duel.card.viewCard}
              </button>
            )}
          </div>
        </>,
        document.body
      )}

      {/* Zoom modal - using portal to escape any transform context */}
      {showZoom && createPortal(
        <div
          className="fixed inset-0 bg-black/40 z-[9999]"
          onClick={() => setShowZoom(false)}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <img
            src={imageUrl}
            alt={card.card.fullName || card.card.name}
            className="absolute max-h-[65vh] max-w-[65vw] object-contain rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
            style={{
              left: `calc(50% + ${zoomPosition.x}px)`,
              top: `calc(50% + ${zoomPosition.y}px)`,
              transform: `translate(-50%, -50%)${rotateOnZoom ? ' rotate(90deg)' : ''}`,
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleMouseDown}
            draggable={false}
          />
        </div>,
        document.body
      )}
    </div>
  );
});

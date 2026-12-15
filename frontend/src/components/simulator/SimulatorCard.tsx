import { useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Search } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useLongPress } from '@/hooks/useLongPress';

interface SimulatorCardProps {
  card: CardInGame;
  source: 'board' | 'inkZone' | 'hand';
  isMobile?: boolean;
  onClick?: (card: CardInGame) => void;
  onContextMenu?: (card: CardInGame, position: { x: number; y: number }) => void;
  onViewCard?: (card: CardInGame) => void;
  onTapToggle?: (instanceId: string) => void;
  size?: 'small' | 'medium' | 'large';
  showStackCount?: boolean;
  showLocationBand?: boolean;
}

export function SimulatorCard({
  card,
  source,
  isMobile = false,
  onClick,
  onContextMenu,
  onViewCard,
  onTapToggle,
  size = 'medium',
  showStackCount = true,
  showLocationBand = true,
}: SimulatorCardProps) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${source}-${card.instanceId}`,
    data: { card, source },
    disabled: isMobile,
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  const longPressTriggeredRef = useRef(false);

  const handleTapToggle = () => {
    longPressTriggeredRef.current = true;
    onTapToggle?.(card.instanceId);
  };

  const longPressHandlers = useLongPress({
    onLongPress: handleTapToggle,
    delay: 500,
  });

  const handleClick = (e: React.MouseEvent) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (isMobile) {
      e.stopPropagation();
      onClick?.(card);
    } else if (!isDragging) {
      e.stopPropagation();
      // On desktop, left-click on board/ink cards triggers tap/untap
      if ((source === 'board' || source === 'inkZone') && onTapToggle) {
        onTapToggle(card.instanceId);
      } else {
        onClick?.(card);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onContextMenu) {
      onContextMenu(card, { x: e.clientX, y: e.clientY });
    } else {
      handleTapToggle();
    }
  };

  const handleZoomClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewCard?.(card);
  };

  const handleZoomPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  // Size classes
  // Desktop sizes from lg up, smaller cards on tablets and phones (short = phone in landscape)
  const sizeClasses = {
    small: 'w-14 sm:w-16 md:w-24 lg:w-32 short:w-12',
    medium: 'w-20 sm:w-24 md:w-32 lg:w-44 short:w-16',
    large: 'w-24 sm:w-28 md:w-40 lg:w-52 short:w-20',
  };

  const stackCount = card.stackedCards?.length || 0;

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      {...longPressHandlers}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      className={`relative transition-all cursor-pointer group ${
        isDragging ? 'opacity-50 scale-95' : 'hover:scale-105'
      } ${card.isTapped ? 'rotate-[20deg] origin-center' : ''}`}
    >
      {/* Card image */}
      <img
        src={imageUrl}
        alt={cardName}
        className={`${sizeClasses[size]} h-auto rounded-lg shadow-lg transition-transform duration-200`}
        draggable={false}
      />

      {/* Stacked cards indicator */}
      {showStackCount && stackCount > 0 && (
        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg border-2 border-purple-800 z-10">
          +{stackCount}
        </div>
      )}

      {/* Location color band */}
      {showLocationBand && card.locationColor && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5 rounded-b-lg"
          style={{ backgroundColor: card.locationColor }}
        />
      )}

      {/* Zoom icon (touch devices zoom from the card menu) */}
      {onViewCard && !isMobile && (
        <button
          onClick={handleZoomClick}
          onPointerDown={handleZoomPointerDown}
          className="absolute bottom-1 right-1 p-1.5 bg-black/70 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity hover:bg-black/90 z-10"
          title="View card"
        >
          <Search size={12} className="text-white" />
        </button>
      )}
    </div>
  );
}

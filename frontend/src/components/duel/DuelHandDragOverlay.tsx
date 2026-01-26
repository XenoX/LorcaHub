import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { CardInGame } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedImageUrl, getLocalizedCardName } from '../../utils/cardImageUtils';

interface ActionButtonProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  accentColor: string;
  hoverAccentColor: string;
  isHovered?: boolean;
  shortcut?: string;
  onClick?: () => void;
  isDroppable?: boolean;
}

/**
 * Reusable action button - used for both drag & drop zones and click actions
 */
export function ActionButton({
  id,
  label,
  icon,
  accentColor,
  hoverAccentColor,
  isHovered = false,
  shortcut,
  onClick,
  isDroppable = false,
}: ActionButtonProps) {
  const { setNodeRef } = useDroppable({ id, disabled: !isDroppable });
  const [isMouseHovered, setIsMouseHovered] = useState(false);

  const isActive = isHovered || isMouseHovered;

  return (
    <div
      ref={isDroppable ? setNodeRef : undefined}
      onClick={onClick}
      onMouseEnter={() => setIsMouseHovered(true)}
      onMouseLeave={() => setIsMouseHovered(false)}
      className={`flex items-center gap-2.5 px-4 py-2 rounded-lg border-2 backdrop-blur-sm transition-all duration-150 ${
        onClick ? 'cursor-pointer' : ''
      } ${
        isActive
          ? `${hoverAccentColor} scale-105 shadow-lg shadow-white/20`
          : `${accentColor} bg-gray-900/80`
      }`}
    >
      <div className="text-white">
        {icon}
      </div>
      <span className="text-base text-white font-medium whitespace-nowrap">
        {label}
      </span>
      {shortcut && (
        <kbd className="text-[10px] text-white/70 bg-white/10 px-1.5 py-0.5 rounded">
          {shortcut}
        </kbd>
      )}
    </div>
  );
}

// Export action zone configs for reuse
export const ACTION_BUTTON_STYLES = {
  play: { accentColor: 'border-green-500', hoverAccentColor: 'border-green-400 bg-green-500/20' },
  ink: { accentColor: 'border-cyan-500', hoverAccentColor: 'border-cyan-400 bg-cyan-500/20' },
  inkHidden: { accentColor: 'border-orange-500', hoverAccentColor: 'border-orange-400 bg-orange-500/20' },
  reveal: { accentColor: 'border-yellow-500', hoverAccentColor: 'border-yellow-400 bg-yellow-500/20' },
  discard: { accentColor: 'border-red-500', hoverAccentColor: 'border-red-400 bg-red-500/20' },
  deck: { accentColor: 'border-purple-500', hoverAccentColor: 'border-purple-400 bg-purple-500/20' },
};

interface DuelHandDraggedCardProps {
  card: CardInGame;
}

/**
 * The card visual shown in the DragOverlay - follows the cursor
 * Position is controlled by the modifier in DuelHand.tsx
 */
export function DuelHandDraggedCard({ card }: DuelHandDraggedCardProps) {
  const { language } = useLanguage();
  const imageUrl = getLocalizedImageUrl(card.card, language);
  const cardName = getLocalizedCardName(card.card, language);

  // Use a simple img instead of DuelCard to avoid overflow issues
  return (
    <img
      src={imageUrl}
      alt={cardName}
      className="w-36 h-auto rounded-lg shadow-2xl opacity-80"
      style={{ pointerEvents: 'none' }}
    />
  );
}

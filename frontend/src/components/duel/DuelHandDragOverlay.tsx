import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { CardInGame } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedImageUrl, getLocalizedCardName } from '../../utils/cardImageUtils';
import {
  Play,
  Droplet,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Shuffle,
} from 'lucide-react';

interface ActionZone {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
  secondaryIcon?: React.ReactNode;
  accentColor: string;
  hoverAccentColor: string;
}

// Action zone definitions
const ACTION_ZONES = {
  play: { id: 'play', labelKey: 'play', icon: <Play className="w-5 h-5" />, accentColor: 'border-green-500', hoverAccentColor: 'border-green-400 bg-green-500/20' },
  inkRevealed: { id: 'ink-revealed', labelKey: 'inkRevealed', icon: <Droplet className="w-5 h-5" />, accentColor: 'border-cyan-500', hoverAccentColor: 'border-cyan-400 bg-cyan-500/20' },
  inkHidden: { id: 'ink-hidden', labelKey: 'inkHidden', icon: <EyeOff className="w-5 h-5" />, accentColor: 'border-orange-500', hoverAccentColor: 'border-orange-400 bg-orange-500/20' },
  reveal: { id: 'reveal', labelKey: 'reveal', icon: <Eye className="w-5 h-5" />, accentColor: 'border-yellow-500', hoverAccentColor: 'border-yellow-400 bg-yellow-500/20' },
  discard: { id: 'discard', labelKey: 'discard', icon: <Trash2 className="w-5 h-5" />, accentColor: 'border-red-500', hoverAccentColor: 'border-red-400 bg-red-500/20' },
  deckTop: { id: 'deck-top', labelKey: 'deckTop', icon: <ArrowUp className="w-5 h-5" />, accentColor: 'border-purple-500', hoverAccentColor: 'border-purple-400 bg-purple-500/20' },
  deckBottom: { id: 'deck-bottom', labelKey: 'deckBottom', icon: <ArrowDown className="w-5 h-5" />, accentColor: 'border-purple-500', hoverAccentColor: 'border-purple-400 bg-purple-500/20' },
  deckShuffle: { id: 'deck-shuffle', labelKey: 'deckShuffle', icon: <Shuffle className="w-5 h-5" />, accentColor: 'border-purple-500', hoverAccentColor: 'border-purple-400 bg-purple-500/20' },
};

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

function DroppableButton({ zone, isHovered }: { zone: ActionZone; isHovered: boolean }) {
  const { t } = useLanguage();

  const labels: Record<string, string> = {
    play: t.duel.hand.play,
    inkRevealed: t.duel.hand.ink,
    inkHidden: t.duel.hand.hidden,
    reveal: t.duel.hand.revealed,
    discard: t.duel.hand.discard,
    deckTop: t.duel.hand.top,
    deckBottom: t.duel.hand.bottom,
    deckShuffle: t.duel.hand.shuffleIn,
  };

  return (
    <ActionButton
      id={zone.id}
      label={labels[zone.labelKey]}
      icon={zone.icon}
      accentColor={zone.accentColor}
      hoverAccentColor={zone.hoverAccentColor}
      isHovered={isHovered}
      isDroppable
    />
  );
}

interface DuelHandActionZonesProps {
  hoveredAction: string | null;
  showDeckActions: boolean;
}

/**
 * Fixed action zones overlay - rendered separately from DragOverlay
 * Grouped buttons in a flat arc above the dragged card
 */
export function DuelHandActionZones({
  hoveredAction,
  showDeckActions,
}: DuelHandActionZonesProps) {
  return (
    <div className="fixed inset-0 z-[10000] pointer-events-none">
      {/* Action bar - positioned near the hand */}
      <div
        className="absolute pointer-events-auto flex items-end gap-3"
        style={{
          left: '50%',
          bottom: '16%',
          transform: 'translateX(-50%)',
        }}
      >
        {/* Play */}
        <DroppableButton
          zone={ACTION_ZONES.play}
          isHovered={hoveredAction === 'play'}
        />

        {/* Ink group - stacked */}
        <div className="flex flex-col gap-1">
          <DroppableButton
            zone={ACTION_ZONES.inkHidden}
            isHovered={hoveredAction === 'ink-hidden'}
          />
          <DroppableButton
            zone={ACTION_ZONES.inkRevealed}
            isHovered={hoveredAction === 'ink-revealed'}
          />
        </div>

        {/* Reveal */}
        <DroppableButton
          zone={ACTION_ZONES.reveal}
          isHovered={hoveredAction === 'reveal'}
        />

        {/* Discard */}
        <DroppableButton
          zone={ACTION_ZONES.discard}
          isHovered={hoveredAction === 'discard'}
        />

        {/* Deck group - stacked (only if showDeckActions) */}
        {showDeckActions && (
          <div className="flex flex-col gap-1">
            <DroppableButton
              zone={ACTION_ZONES.deckTop}
              isHovered={hoveredAction === 'deck-top'}
            />
            <DroppableButton
              zone={ACTION_ZONES.deckShuffle}
              isHovered={hoveredAction === 'deck-shuffle'}
            />
            <DroppableButton
              zone={ACTION_ZONES.deckBottom}
              isHovered={hoveredAction === 'deck-bottom'}
            />
          </div>
        )}
      </div>
    </div>
  );
}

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

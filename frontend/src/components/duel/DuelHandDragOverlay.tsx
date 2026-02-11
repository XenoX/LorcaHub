import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useIsTouchDevice } from '../../hooks/useInputMethod';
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
  const isTouchDevice = useIsTouchDevice();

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
      {shortcut && !isTouchDevice && (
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
  velocity?: { x: number; y: number };
}

/**
 * The card visual shown in the DragOverlay - follows the cursor
 * Applies natural 3D rotation and lighting effects based on movement velocity
 */
export function DuelHandDraggedCard({ card, velocity = { x: 0, y: 0 } }: DuelHandDraggedCardProps) {
  const { language } = useLanguage();
  const imageUrl = getLocalizedImageUrl(card.card, language);
  const cardName = getLocalizedCardName(card.card, language);

  // Calculate rotation based on horizontal velocity (like tilting a card while moving)
  const rotation = Math.max(-20, Math.min(20, velocity.x * 1.2));

  // Calculate 3D tilt based on velocity for depth effect
  const tiltX = Math.max(-40, Math.min(40, -velocity.y * 2.5)); // Tilt forward/back
  const tiltY = Math.max(-40, Math.min(40, velocity.x * 2.5));  // Tilt left/right

  // Dynamic shadow based on movement (faster = more elevated look)
  const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
  const elevation = Math.min(40, 15 + speed * 2);
  const shadowBlur = Math.min(60, 30 + speed * 3);

  // Light reflection position based on tilt
  const lightX = 50 - tiltY * 2;
  const lightY = 50 - tiltX * 2;
  const lightIntensity = Math.min(0.5, 0.2 + speed * 0.03);

  return (
    <div
      className="relative inline-block rounded-lg overflow-hidden"
      style={{
        transform: `perspective(400px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotateZ(${rotation}deg) scale(1.15)`,
        transition: 'transform 80ms ease-out',
        willChange: 'transform',
        opacity: 0.7,
        boxShadow: `
          0 ${elevation}px ${shadowBlur}px rgba(0, 0, 0, 0.6),
          0 ${elevation / 2}px ${shadowBlur / 2}px rgba(0, 0, 0, 0.4),
          0 2px 8px rgba(0, 0, 0, 0.3)
        `,
        pointerEvents: 'none',
      }}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="w-36 h-auto block"
      />
      {/* Light reflection */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 50% at ${lightX}% ${lightY}%, rgba(255, 255, 255, ${lightIntensity}) 0%, transparent 60%)`,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

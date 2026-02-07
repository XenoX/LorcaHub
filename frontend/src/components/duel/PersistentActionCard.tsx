import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useIsTouchDevice } from '../../hooks/useInputMethod';
import type { CardInGame } from '../../types/duel.types';
import { getLocalizedImageUrl } from '../../utils/cardImageUtils';

interface PersistentActionCardProps {
  card: CardInGame;
  isOwner: boolean;
  onDismiss: () => void;
  /** Position: 'top' = above opponent's ink (top-right), 'bottom' = above my ink (bottom-right) */
  position: 'top' | 'bottom';
}

export function PersistentActionCard({ card, isOwner, onDismiss, position }: PersistentActionCardProps) {
  const { t, language } = useLanguage();
  const isTouchDevice = useIsTouchDevice();
  const [isPeeking, setIsPeeking] = useState(false);
  const imageUrl = getLocalizedImageUrl({ imageUrl: card.card.imageUrl, imageUrls: card.card.imageUrls }, language);

  const handleCardClick = () => {
    if (isTouchDevice) {
      // First tap peeks, second tap (while peeking) dismisses if owner
      if (isPeeking && isOwner) {
        onDismiss();
      } else {
        setIsPeeking(!isPeeking);
      }
    } else if (isOwner) {
      onDismiss();
    }
  };

  // Position classes based on where the card should appear (fixed position, no movement on peek)
  const positionClasses = position === 'top'
    ? 'top-24 right-36'
    : 'bottom-[40%] right-36';

  return createPortal(
    <div
      className={`fixed z-[90] pointer-events-auto transition-all duration-300 ease-out ${positionClasses}`}
      onMouseEnter={!isTouchDevice ? () => setIsPeeking(true) : undefined}
      onMouseLeave={!isTouchDevice ? () => setIsPeeking(false) : undefined}
      onClick={handleCardClick}
    >
      {/* Card container with glow effect */}
      <div className="relative">
        {/* Glow effect */}
        <div className={`absolute inset-0 rounded-lg bg-purple-500/30 blur-lg transition-all duration-300 ${
          isPeeking ? 'bg-purple-500/40 blur-xl' : ''
        }`} />

        {/* Card image with animated rotating gradient border */}
        <div className="relative">
          {/* Rotating gradient border wrapper */}
          <div
            className={`rounded-xl transition-all duration-300 ease-out ${isPeeking ? 'p-1' : 'p-0.5'}`}
            style={{
              background: 'conic-gradient(from var(--border-angle), #F9A825, #9C27B0, #4CAF50, #E53935, #1E88E5, #78909C, #F9A825)',
              animation: 'rotateBorder 3s linear infinite',
            } as React.CSSProperties}
          >
            <style>{`
              @property --border-angle {
                syntax: '<angle>';
                initial-value: 0deg;
                inherits: false;
              }
              @keyframes rotateBorder {
                to {
                  --border-angle: 360deg;
                }
              }
            `}</style>
            <img
              src={imageUrl}
              alt={card.card.fullName}
              className={`w-auto rounded-lg shadow-2xl box-border transition-all duration-300 ease-out cursor-pointer ${
                isPeeking
                  ? 'h-[45vh] max-h-[450px]'
                  : 'h-[20vh] max-h-[200px]'
              }`}
            />
          </div>

          {/* ACTION badge */}
          <div className={`absolute left-1/2 -translate-x-1/2 bg-purple-600 text-white rounded-full font-bold shadow-lg transition-all duration-300 ${
            isPeeking
              ? '-top-3 px-3 py-1 text-sm'
              : '-top-2 px-2 py-0.5 text-xs'
          }`}>
            ACTION
          </div>

          {/* Dismiss button (only for owner) - positioned at bottom of card */}
          {isOwner && (
            <button
              onClick={(e) => { e.stopPropagation(); onDismiss(); }}
              className={`absolute left-1/2 -translate-x-1/2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow-lg flex items-center transition-all duration-300 ${
                isPeeking
                  ? '-bottom-4 px-4 py-2 text-base gap-2'
                  : '-bottom-3 px-3 py-1.5 text-sm gap-1.5'
              }`}
            >
              <Check className={`transition-all duration-300 ${isPeeking ? 'w-5 h-5' : 'w-4 h-4'}`} />
              {t.duel.persistentAction?.resolve || 'Resolve'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

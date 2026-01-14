import { useState } from 'react';
import type { Card } from '../../types/card.types';

interface CardWithLoaderProps {
  card: Card;
  imageUrl: string;
  cardName: string;
  quantity: number;
  onAddCard: () => void;
  onViewCard: () => void;
  // Collection info (always shown when available)
  ownedQuantity?: number;
}

export function CardWithLoader({
  imageUrl,
  cardName,
  quantity,
  onAddCard,
  onViewCard,
  ownedQuantity,
}: CardWithLoaderProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="relative" style={{ paddingTop: !isLoaded ? '140%' : undefined }}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" />
      )}
      <img
        src={imageUrl}
        alt={cardName}
        className={`w-full rounded-lg shadow-lg hover:scale-105 transition-transform cursor-pointer transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        onClick={onAddCard}
        onLoad={() => setIsLoaded(true)}
      />
      {/* Collection info badge (top right) - shows deck/owned quantities */}
      {ownedQuantity !== undefined && isLoaded && (
        <div className={`absolute top-2 right-2 bg-gray-900/90 backdrop-blur-sm rounded-lg px-2 py-1 text-xs font-semibold shadow-lg ${
          ownedQuantity >= quantity && ownedQuantity > 0 ? 'text-green-400' : 'text-red-400'
        }`}>
          {quantity || 0} / {ownedQuantity}
        </div>
      )}
      {isLoaded && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onViewCard();
          }}
          className="absolute bottom-2 right-2 bg-gray-800/90 hover:bg-gray-700 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg transition"
          title="Voir la carte"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </button>
      )}
    </div>
  );
}

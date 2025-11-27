import { useState } from 'react';
import type { Card } from '../../types/card.types';

interface CardWithLoaderProps {
  card: Card;
  imageUrl: string;
  cardName: string;
  quantity: number;
  onAddCard: () => void;
  onViewCard: () => void;
}

export function CardWithLoader({
  imageUrl,
  cardName,
  quantity,
  onAddCard,
  onViewCard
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
      {quantity > 0 && (
        <div className="absolute top-2 right-2 bg-purple-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-lg">
          {quantity}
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

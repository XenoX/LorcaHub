import { Link } from 'react-router-dom';
import { fallbackToOriginalImage } from '../../utils/cardThumbnail';

export interface ShowcaseCard {
  id: string;
  imageUrl: string;
  name: string;
}

interface HeroCardFanProps {
  cards: ShowcaseCard[];
  isLoading: boolean;
}

// Position of each card in the fan, from left to right (centre card on top)
const SLOTS = [
  { x: -78, y: 22, rotate: -16, z: 1 },
  { x: -40, y: 6, rotate: -8, z: 2 },
  { x: 0, y: 0, rotate: 0, z: 3 },
  { x: 40, y: 6, rotate: 8, z: 2 },
  { x: 78, y: 22, rotate: 16, z: 1 },
];

export function HeroCardFan({ cards, isLoading }: HeroCardFanProps) {
  const visible = cards.slice(0, SLOTS.length);
  // Put the first card (the most valuable one) in the centre slot
  const order = [3, 1, 0, 2, 4];

  return (
    <div className="relative mx-auto h-[260px] w-full max-w-[520px] sm:h-[360px] lg:h-[460px]" aria-hidden={isLoading}>
      {/* Glow */}
      <div className="absolute left-1/2 top-1/2 h-3/4 w-3/4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-purple-600/30 via-amber-500/20 to-purple-500/30 blur-3xl" />

      {SLOTS.map((slot, i) => {
        const card = visible[order[i]];
        const style = {
          transform: `translate(-50%, -50%) translateX(${slot.x}%) translateY(${slot.y}px) rotate(${slot.rotate}deg)`,
          zIndex: slot.z,
        };
        const base =
          'absolute left-1/2 top-1/2 aspect-[5/7] w-[118px] rounded-xl sm:w-[180px] lg:w-[230px]';

        if (!card) {
          return isLoading ? (
            <div key={i} className={`${base} animate-pulse bg-gray-800 ring-1 ring-white/5`} style={style} />
          ) : null;
        }

        return (
          <Link
            key={card.id}
            to={`/cards/${card.id}`}
            className={`${base} group transition-transform duration-300 hover:!z-10`}
            style={style}
          >
            <img
              src={card.imageUrl}
              alt={card.name}
              className="h-full w-full rounded-xl object-cover shadow-2xl shadow-black/60 ring-1 ring-white/10 transition-transform duration-300 group-hover:-translate-y-4 group-hover:scale-105"
              loading="eager"
              decoding="async"
              onError={fallbackToOriginalImage}
            />
          </Link>
        );
      })}
    </div>
  );
}

import { useMemo } from 'react';

interface FloatingCard {
  id: number;
  imageUrl: string;
  rotation: number;
  translateX: number;
  translateY: number;
  scale: number;
  delay: number;
  zIndex: number;
}

interface FloatingCardsProps {
  className?: string;
}

// Featured Lorcana cards to display (using card IDs that are likely to exist)
const FEATURED_CARDS = [
  '/cards/1-116_2ba1a5b3.webp', // Elsa - Snow Queen
  '/cards/1-1_ce5cc63b.webp',   // Ariel - On Human Legs
  '/cards/1-89_d3c45fdb.webp',  // Mickey Mouse - True Friend
  '/cards/1-183_5dbae44c.webp', // Stitch - Carefree Surfer
  '/cards/1-156_e9a3d5fc.webp', // Maleficent - Monstrous Dragon
];

export function FloatingCards({ className = '' }: FloatingCardsProps) {
  const cards = useMemo<FloatingCard[]>(() => {
    const positions = [
      { rotation: -15, translateX: -45, translateY: -10, scale: 0.85, zIndex: 1 },
      { rotation: -8, translateX: -25, translateY: 5, scale: 0.95, zIndex: 2 },
      { rotation: 0, translateX: 0, translateY: -5, scale: 1, zIndex: 3 },
      { rotation: 8, translateX: 25, translateY: 5, scale: 0.95, zIndex: 2 },
      { rotation: 15, translateX: 45, translateY: -10, scale: 0.85, zIndex: 1 },
    ];

    return FEATURED_CARDS.map((imageUrl, i) => ({
      id: i,
      imageUrl,
      ...positions[i],
      delay: i * 0.5,
    }));
  }, []);

  return (
    <div className={`relative flex justify-center items-center ${className}`} style={{ perspective: '1000px' }}>
      {cards.map((card) => (
        <div
          key={card.id}
          className="absolute w-32 md:w-44 lg:w-52 transition-transform duration-500 hover:scale-110 hover:z-50"
          style={{
            transform: `translateX(${card.translateX}%) translateY(${card.translateY}%) rotate(${card.rotation}deg) scale(${card.scale})`,
            zIndex: card.zIndex,
            animation: `float 6s ease-in-out infinite`,
            animationDelay: `${card.delay}s`,
            ['--rotation' as string]: `${card.rotation}deg`,
          }}
        >
          <div
            className="relative rounded-xl overflow-hidden shadow-2xl"
            style={{
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 30px rgba(255, 184, 0, 0.2)',
            }}
          >
            <img
              src={card.imageUrl}
              alt=""
              className="w-full h-auto"
              loading="eager"
              onError={(e) => {
                // Hide card if image fails to load
                (e.target as HTMLImageElement).parentElement!.parentElement!.style.display = 'none';
              }}
            />
            {/* Gold border effect */}
            <div
              className="absolute inset-0 rounded-xl pointer-events-none"
              style={{
                border: '2px solid rgba(255, 184, 0, 0.3)',
                boxShadow: 'inset 0 0 20px rgba(255, 184, 0, 0.1)',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

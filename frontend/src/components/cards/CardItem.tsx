import type { Card } from '../../types/card.types';

interface CardItemProps {
  card: Card;
  onClick?: (card: Card) => void;
}

export function CardItem({ card, onClick }: CardItemProps) {
  // Get the first available translation (should be requested language or English fallback)
  const translation = card.translations && card.translations.length > 0 ? card.translations[0] : null;

  if (!translation) {
    // Should not happen with backend fallback, but handle gracefully
    return null;
  }

  const handleClick = () => {
    if (onClick) {
      onClick(card);
    }
  };

  const getColorHex = (color: string): string => {
    const colorMap: Record<string, string> = {
      'Amber': '#FFB800',
      'Amethyst': '#9B59B6',
      'Emerald': '#27AE60',
      'Ruby': '#E74C3C',
      'Sapphire': '#3498DB',
      'Steel': '#95A5A6',
    };
    return colorMap[color] || '#FFB800';
  };

  const colors = card.colors && card.colors.length > 0 ? card.colors : ['Amber'];
  const isMultiColor = colors.length > 1;

  if (isMultiColor) {
    const gradientColors = colors.map(getColorHex).join(', ');
    return (
      <div
        className="w-full relative cursor-pointer rounded-xl overflow-hidden group transform transition-all duration-300 hover:scale-105 hover:shadow-2xl"
        onClick={handleClick}
      >
        {/* Image */}
        <img
          src={translation.imageUrl}
          alt={translation.fullName}
          className="w-full object-contain transition-transform duration-300 rounded-xl"
          loading="lazy"
        />
        {/* Gradient border overlay */}
        <div
          className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{
            background: `linear-gradient(135deg, ${gradientColors})`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            padding: '4px',
          }}
        />
        {/* Glow effect */}
        <div
          className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none blur-xl"
          style={{
            background: `linear-gradient(135deg, ${gradientColors})`,
          }}
        />
      </div>
    );
  }

  // Single color
  const ringColor = getColorHex(colors[0]);
  return (
    <div
      className="w-full relative cursor-pointer rounded-xl hover:ring-4 transition-all duration-300 overflow-hidden transform hover:scale-105 hover:shadow-2xl"
      style={{ '--tw-ring-color': ringColor } as React.CSSProperties}
      onClick={handleClick}
    >
      <img
        src={translation.imageUrl}
        alt={translation.fullName}
        className="w-full object-contain transition-transform duration-300 rounded-xl"
        loading="lazy"
      />
      {/* Glow effect */}
      <div
        className="absolute inset-0 rounded-xl opacity-0 hover:opacity-20 transition-opacity duration-300 pointer-events-none blur-xl"
        style={{
          background: ringColor,
        }}
      />
    </div>
  );
}



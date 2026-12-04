import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ColorIcon } from '../cards/ColorIcon';
import { getCoconutAbility, getCoconutTitle } from '../../constants/coconut';
import type { CoconutDefinition } from '../../constants/coconut';
import type { Card } from '../../types/card.types';
import { getCardImageForLanguage } from './useCoconutCharacterCards';

interface CoconutCardTileProps {
  coconut: CoconutDefinition;
  card?: Card;
  language: string;
  /** Compact layout: smaller artwork, ability clamped */
  compact?: boolean;
  badge?: string;
}

/** A Coconut card: artwork of the associated character, Coconut name, ink and ability. */
export function CoconutCardTile({ coconut, card, language, compact, badge }: CoconutCardTileProps) {
  const [loaded, setLoaded] = useState(false);
  const imageUrl = card ? getCardImageForLanguage(card, language) : undefined;

  return (
    <div className="flex gap-3 text-left">
      <div className={`relative flex-shrink-0 self-start aspect-[488/681] rounded-lg overflow-hidden bg-gray-700/50 ${compact ? 'w-16' : 'w-24'}`}>
        {(!imageUrl || !loaded) && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
          </div>
        )}
        {imageUrl && (
          <img
            src={imageUrl}
            alt={coconut.characterFullName}
            className={`w-full h-full object-cover transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
            onLoad={() => setLoaded(true)}
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <ColorIcon color={coconut.ink} size="sm" />
          <h3 className="font-semibold text-white text-sm leading-tight">{getCoconutTitle(coconut)}</h3>
        </div>
        {badge && (
          <span className="inline-block mb-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-medium uppercase tracking-wide">
            {badge}
          </span>
        )}
        <p className={`text-gray-300 text-xs leading-relaxed ${compact ? 'line-clamp-3' : ''}`}>
          {getCoconutAbility(coconut, language)}
        </p>
      </div>
    </div>
  );
}

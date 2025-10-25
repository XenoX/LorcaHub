import { useQuery } from '@tanstack/react-query';
import { cardService } from '@/services/cardService';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcons } from './ColorIcon';
import { RarityIcon } from './RarityIcon';
import { InkCost } from './InkCost';
import { formatSetReference } from '@/utils/sets';
import type { Card } from '@/types/card.types';

interface CardDetailsModalProps {
  card: Card | null;
  onClose: () => void;
}

// Format card number with variant
// - No variant: "4"
// - Single letter: "4a", "4b" (no slash, lowercase)
// - Multi-character: "4/P3", "4/D23" (with slash, uppercase)
function formatCardNumber(number: number, variant: string | null): string {
  if (!variant) {
    return `${number}`;
  } else if (variant.length === 1) {
    // Single letter: variant="a" → "4a"
    return `${number}${variant}`;
  } else {
    // Multi-character: variant="p3" → "4/P3", variant="d23" → "4/D23"
    return `${number}/${variant.toUpperCase()}`;
  }
}

export function CardDetailsModal({ card, onClose }: CardDetailsModalProps) {
  const { language, t } = useLanguage();

  // Fetch reprints for selected card
  const { data: reprints } = useQuery({
    queryKey: ['card-reprints', card?.id, language],
    queryFn: () => card ? cardService.getCardReprints(card.id, language) : Promise.resolve([]),
    enabled: !!card,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (!card) return null;

  return (
    <div
      className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-amber-500/30 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
            {card.translations[0]?.fullName}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-amber-400 text-3xl transition-colors hover:rotate-90 transform duration-200"
          >
            ×
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Image */}
          <div>
            <img
              src={card.translations[0]?.imageUrl}
              alt={card.translations[0]?.fullName}
              className="w-full rounded-lg"
            />
          </div>

          {/* Détails */}
          <div className="space-y-4 text-white">
            <div>
              <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.type}</h3>
              <p>{t.cardType[card.type]}</p>
            </div>

            <div>
              <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.cost}</h3>
              <InkCost cost={card.cost} size="lg" />
            </div>

            {card.colors.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.colors}</h3>
                <ColorIcons colors={card.colors} size="md" />
              </div>
            )}

            <div className="grid grid-cols-3 gap-4">
              {card.strength !== null && (
                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.strength}</h3>
                  <p>{card.strength}</p>
                </div>
              )}
              {card.willpower !== null && (
                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.willpower}</h3>
                  <p>{card.willpower}</p>
                </div>
              )}
              {card.lore !== null && (
                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.lore}</h3>
                  <p>{card.lore}</p>
                </div>
              )}
            </div>

            {card.translations[0]?.text && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.text}</h3>
                <p className="text-sm">{card.translations[0].text}</p>
              </div>
            )}

            {card.translations[0]?.flavorText && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.flavorText}</h3>
                <p className="text-sm italic text-gray-300">
                  {card.translations[0].flavorText}
                </p>
              </div>
            )}

            <div>
              <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.rarity}</h3>
              <RarityIcon rarity={card.rarity} size="md" />
            </div>

            <div>
              <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.set}</h3>
              <div className="flex flex-wrap gap-2">
                {reprints && reprints.length > 0 ? (
                  reprints.map((reprint, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-gray-700 rounded-lg text-sm font-mono"
                    >
                      {formatSetReference(reprint.setCode)}{' '}
                      <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                    </span>
                  ))
                ) : (
                  <span className="px-3 py-1 bg-gray-700 rounded-lg text-sm font-mono">
                    {formatSetReference(card.setCode)}{' '}
                    <span className="text-gray-400">#{formatCardNumber(card.number, card.variant)}</span>
                  </span>
                )}
              </div>
            </div>

            {card.subtypes.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.subtypes}</h3>
                <p>{card.subtypes.join(', ')}</p>
              </div>
            )}

            {card.artists.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.artists}</h3>
                <p>{card.artists.join(', ')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

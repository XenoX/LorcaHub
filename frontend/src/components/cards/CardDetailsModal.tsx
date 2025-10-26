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
          <div className="space-y-4">
            <img
              src={card.translations[0]?.imageUrl}
              alt={card.translations[0]?.fullName}
              className="w-full rounded-lg"
            />

            {/* CardMarket Prices */}
            {card.cardMarketPrices && card.cardMarketPrices.length > 0 && (() => {
              // Toujours utiliser les prix en anglais
              const currentLanguagePrices = card.cardMarketPrices.find(
                (price) => price.language === 'en'
              );

              if (!currentLanguagePrices) return null;

              const formatPrice = (price: number | null) =>
                price !== null ? `€${Number(price).toFixed(2)}` : '-';

              const formatDate = (date: Date) => {
                const d = new Date(date);
                return d.toLocaleDateString(language, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });
              };

              return (
                <div className="pt-4 border-t border-gray-700">
                  <h3 className="font-bold text-gray-400 mb-3">{t.cardDetails.prices}</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {currentLanguagePrices.avg !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceAvg}</div>
                        <div className="text-amber-400 font-bold">{formatPrice(currentLanguagePrices.avg)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.trend !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceTrend}</div>
                        <div className="text-blue-400 font-bold">{formatPrice(currentLanguagePrices.trend)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.low !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceLow}</div>
                        <div className="text-green-400 font-bold">{formatPrice(currentLanguagePrices.low)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.lowExPlus !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceLowExPlus}</div>
                        <div className="text-green-400 font-bold">{formatPrice(currentLanguagePrices.lowExPlus)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.lowFoil !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceLowFoil}</div>
                        <div className="text-purple-400 font-bold">{formatPrice(currentLanguagePrices.lowFoil)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.trendFoil !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceTrendFoil}</div>
                        <div className="text-purple-400 font-bold">{formatPrice(currentLanguagePrices.trendFoil)}</div>
                      </div>
                    )}
                    {currentLanguagePrices.sell !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceSell}</div>
                        <div className="text-gray-300 font-bold">{formatPrice(currentLanguagePrices.sell)}</div>
                      </div>
                    )}
                    {card.cardMarketUrl && (
                      <a
                        href={card.cardMarketUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-gray-700/50 p-2 rounded flex flex-col items-center justify-center hover:bg-blue-600/30 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-1 mb-1">
                          <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </div>
                        <div className="text-gray-400 text-xs text-center group-hover:text-blue-300 transition-colors">
                          {t.cardDetails.viewOnCardMarket || 'Voir sur CardMarket'}
                        </div>
                      </a>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    {t.cardDetails.lastUpdated}: {formatDate(currentLanguagePrices.lastUpdated)}
                  </div>
                </div>
              );
            })()}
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

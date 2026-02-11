import { useState } from 'react';
import { ExternalLink, Copy, Check, Info } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatSetReference, getSetSuffix } from '@/utils/sets';
import type { UserCardCollection } from '@/types/collection.types';
import type { Card } from '@/types/card.types';

// Helper to get card trend prices for a language (with fallback to low prices if trend is 0)
const getCardPrices = (card: Card, language: string) => {
  const prices = card.cardMarketPrices?.find(p => p.language === language) || card.cardMarketPrices?.[0];
  const trend = prices?.trend ?? null;
  const trendFoil = prices?.trendFoil ?? null;
  return {
    trend: trend === 0 ? (prices?.low ?? null) : trend,
    trendFoil: trendFoil === 0 ? (prices?.lowFoil ?? null) : trendFoil,
  };
};

type ListMode = 'wishlist' | 'trade';

interface ListPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: UserCardCollection[];
  mode: ListMode;
  totalPrice: number;
}

const CARDMARKET_LANGUAGE_CODES: Record<string, number> = {
  en: 1,
  fr: 2,
  de: 3,
  it: 5,
};

function getCardMarketUrlWithLanguage(url: string, language: string): string {
  const langCode = CARDMARKET_LANGUAGE_CODES[language] || 1;
  // Replace /en/ path with the appropriate language for fr, de, it
  const urlPath = ['fr', 'de', 'it'].includes(language)
    ? url.replace('/en/', `/${language}/`)
    : url;
  const urlObj = new URL(urlPath);
  urlObj.searchParams.set('language', langCode.toString());
  return urlObj.toString();
}

// Format card number with variant
function formatCardNumber(number: number, variant: string | null): string {
  if (!variant) {
    return `${number}`;
  } else if (variant.length === 1) {
    return `${number}${variant}`;
  } else {
    return `${number}/${variant.toUpperCase()}`;
  }
}

interface CardPriceInfo {
  item: UserCardCollection;
  quantity: number;
  foilQuantity: number;
  unitPrice: number | null;
  unitPriceFoil: number | null;
  totalPrice: number;
}

export function ListPriceModal({
  isOpen,
  onClose,
  items,
  mode,
  totalPrice,
}: ListPriceModalProps) {
  const { language, t } = useLanguage();
  const { formatPrice } = useCurrency();
  const [copySuccess, setCopySuccess] = useState(false);

  if (!isOpen) return null;

  // Calculate cards with prices
  const cardsWithPrices: CardPriceInfo[] = items
    .map((item) => {
      const quantity = mode === 'wishlist' ? item.wishQuantity : item.tradeQuantity;
      const foilQuantity = mode === 'wishlist' ? item.wishFoilQuantity : item.tradeFoilQuantity;

      if (quantity === 0 && foilQuantity === 0) return null;

      const prices = getCardPrices(item.card, language);
      const unitPrice = prices.trend;
      const unitPriceFoil = prices.trendFoil;

      const normalTotal = unitPrice !== null && quantity > 0 ? unitPrice * quantity : 0;
      const foilTotal = unitPriceFoil !== null && foilQuantity > 0 ? unitPriceFoil * foilQuantity : 0;
      const cardTotalPrice = normalTotal + foilTotal;

      return {
        item,
        quantity,
        foilQuantity,
        unitPrice,
        unitPriceFoil,
        totalPrice: cardTotalPrice,
      };
    })
    .filter((item): item is CardPriceInfo => item !== null)
    .sort((a, b) => {
      // Sort by total price descending, then by name
      if (b.totalPrice !== a.totalPrice) {
        return b.totalPrice - a.totalPrice;
      }
      const aName = a.item.card.translations?.[0]?.fullName || '';
      const bName = b.item.card.translations?.[0]?.fullName || '';
      return aName.localeCompare(bName);
    });

  const totalCardsCount = cardsWithPrices.reduce(
    (sum, c) => sum + c.quantity + c.foilQuantity,
    0
  );

  // Generate want list string for CardMarket (format: "quantity fullName (Set Name)" per line)
  const generateWantListString = (): string => {
    return cardsWithPrices
      .map((c) => {
        // Use English translation for CardMarket compatibility
        const englishTranslation = c.item.card.translations?.find(tr => tr.language === 'en');
        const fullName = englishTranslation?.fullName || c.item.card.translations?.[0]?.fullName || 'Unknown Card';
        const totalQty = c.quantity + c.foilQuantity;
        const suffix = getSetSuffix(c.item.card.setCode, c.item.card.variant, c.item.card.rarity);
        return `${totalQty} ${fullName}${suffix ? ` ${suffix}` : ''}`;
      })
      .join('\n');
  };

  const handleCopyToWantList = async () => {
    const wantListString = generateWantListString();
    try {
      await navigator.clipboard.writeText(wantListString);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const getTranslation = (item: UserCardCollection) => {
    return item.card.translations?.find(tr => tr.language === language)
      || item.card.translations?.[0];
  };

  // Colors based on mode
  const gradientFrom = mode === 'wishlist' ? 'from-pink-400' : 'from-green-400';
  const gradientTo = mode === 'wishlist' ? 'to-rose-300' : 'to-emerald-300';
  const borderColor = mode === 'wishlist' ? 'border-pink-500/30' : 'border-green-500/30';
  const bgColor = mode === 'wishlist' ? 'bg-pink-900/30' : 'bg-green-900/30';
  const hoverBorder = mode === 'wishlist' ? 'hover:border-pink-500/30' : 'hover:border-green-500/30';
  const textColor = mode === 'wishlist' ? 'text-pink-400' : 'text-green-400';

  const title = mode === 'wishlist'
    ? (t.collection?.wishlistPriceTitle || 'Wishlist')
    : (t.collection?.tradeListPriceTitle || 'Trade List');

  const summary = (t.collection?.listPriceSummary || '{cards} cards ({unique} unique)')
    .replace('{cards}', totalCardsCount.toString())
    .replace('{unique}', cardsWithPrices.length.toString());

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-6 w-full max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl ${borderColor} border animate-scale-in flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className={`text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r ${gradientFrom} ${gradientTo}`}>
              {title}
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              {summary}
            </p>
          </div>
          <button
            onClick={onClose}
            className={`text-gray-400 hover:${textColor} text-3xl transition-colors hover:rotate-90 transform duration-200`}
          >
            ×
          </button>
        </div>

        {/* Total Price Banner */}
        <div className={`${bgColor} rounded-lg p-3 mb-4 ${borderColor} border`}>
          <div className="flex justify-between items-center">
            <span className="text-gray-300 font-medium">
              {t.collection?.totalEstimatedPrice || 'Total estimated price'}
            </span>
            <span className={`text-xl font-bold ${textColor}`}>
              {formatPrice(totalPrice)}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {t.collection?.totalPriceTooltip || 'Estimated price based on CardMarket trend prices (or minimum price if trend unavailable). Shipping fees not included.'}
          </p>
        </div>

        {/* Cards List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {cardsWithPrices.map((c) => {
            const translation = getTranslation(c.item);
            const cardMarketUrl = c.item.card.cardMarketUrl;

            return (
              <div
                key={c.item.cardId}
                className={`bg-gray-800/50 rounded-lg p-3 border border-gray-700/50 ${hoverBorder} transition-colors`}
              >
                <div className="flex items-center gap-3">
                  {/* Card Image Thumbnail */}
                  {translation?.imageUrl && (
                    <img
                      src={translation.imageUrl}
                      alt={translation.fullName}
                      className="w-12 h-16 object-cover rounded shadow-md flex-shrink-0"
                    />
                  )}

                  {/* Card Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white truncate">
                        {translation?.fullName || 'Unknown Card'}
                      </span>
                      <span className="text-xs text-gray-500 font-mono flex-shrink-0">
                        {formatSetReference(c.item.card.setCode)} #{formatCardNumber(c.item.card.number, c.item.card.variant)}
                      </span>
                    </div>

                    {/* Quantity and Price Row */}
                    <div className="flex items-center gap-4 mt-1 text-sm flex-wrap">
                      {c.quantity > 0 && (
                        <span className="text-gray-300">
                          ×{c.quantity}
                          {c.unitPrice !== null && (
                            <span className="text-gray-500 ml-1">
                              ({formatPrice(c.unitPrice)})
                            </span>
                          )}
                        </span>
                      )}
                      {c.foilQuantity > 0 && (
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400">
                          ×{c.foilQuantity} foil
                          {c.unitPriceFoil !== null && (
                            <span className="text-gray-500 ml-1">
                              ({formatPrice(c.unitPriceFoil)})
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price and CardMarket Link */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {c.totalPrice > 0 && (
                      <span className="text-amber-400 font-bold">
                        {formatPrice(c.totalPrice)}
                      </span>
                    )}
                    {cardMarketUrl && (
                      <a
                        href={getCardMarketUrlWithLanguage(cardMarketUrl, language)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600/20 hover:bg-blue-600/40 rounded-lg transition-colors group"
                        title={t.cardDetails?.viewOnCardMarket || 'View on CardMarket'}
                      >
                        <ExternalLink size={18} className="text-blue-400 group-hover:text-blue-300" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {cardsWithPrices.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              {t.collection?.noCardsInList || 'No cards in this list'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-gray-700 space-y-3">
          {/* CardMarket Want List Copy Section - Only for wishlist */}
          {mode === 'wishlist' && cardsWithPrices.length > 0 && (
            <div className="space-y-2">
              <button
                onClick={handleCopyToWantList}
                className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
                  copySuccess
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {copySuccess ? (
                  <>
                    <Check size={18} />
                    {t.decks?.copyToWantListSuccess || 'List copied!'}
                  </>
                ) : (
                  <>
                    <Copy size={18} />
                    {t.decks?.copyToWantList || 'Copy for CardMarket'}
                  </>
                )}
              </button>
              <div className="flex items-start gap-2 text-xs text-gray-400">
                <Info size={14} className="flex-shrink-0 mt-0.5" />
                <span>
                  {t.decks?.copyToWantListInfo || 'Paste the content into a CardMarket want list by clicking "Add a decklist" to add all cards.'}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold text-white transition-colors"
          >
            {t.common?.close || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

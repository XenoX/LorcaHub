import { useState } from 'react';
import { ExternalLink, Copy, Check, Info } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatSetReference } from '@/utils/sets';
import type { DeckCard, DeckCollectionStats } from '@/types/deck.types';

interface MissingCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mainDeckCards: DeckCard[];
  collectionStats: DeckCollectionStats;
  totalMissingPrice: number;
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

interface MissingCardInfo {
  deckCard: DeckCard;
  missing: number;
  unitPrice: number | null;
  totalPrice: number | null;
}

export function MissingCardsModal({
  isOpen,
  onClose,
  mainDeckCards,
  collectionStats,
  totalMissingPrice,
}: MissingCardsModalProps) {
  const { language, t } = useLanguage();
  const { formatPrice } = useCurrency();
  const [copySuccess, setCopySuccess] = useState(false);

  if (!isOpen) return null;

  // Calculate missing cards with prices
  const missingCards: MissingCardInfo[] = mainDeckCards
    .map((dc) => {
      const cardCollectionInfo = collectionStats.cards.find(c => c.cardId === dc.cardId);
      const totalOwned = cardCollectionInfo
        ? cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned
        : 0;
      const missing = Math.max(0, dc.quantity - totalOwned);

      if (missing === 0) return null;

      const prices = dc.card.cardMarketPrices?.find(p => p.language === language)
        || dc.card.cardMarketPrices?.[0];
      const trend = prices?.trend ?? null;
      const low = prices?.low ?? null;
      const unitPrice = (trend !== null && Number(trend) > 0) ? trend : low;
      const totalPrice = unitPrice !== null ? unitPrice * missing : null;

      return {
        deckCard: dc,
        missing,
        unitPrice,
        totalPrice,
      };
    })
    .filter((item): item is MissingCardInfo => item !== null)
    .sort((a, b) => {
      // Sort by total price descending, then by name
      if (b.totalPrice !== null && a.totalPrice !== null) {
        return b.totalPrice - a.totalPrice;
      }
      if (b.totalPrice !== null) return 1;
      if (a.totalPrice !== null) return -1;
      return (a.deckCard.card.translations?.[0]?.fullName || '').localeCompare(
        b.deckCard.card.translations?.[0]?.fullName || ''
      );
    });

  const totalCardsNeeded = missingCards.reduce((sum, mc) => sum + mc.missing, 0);

  // Generate want list string for CardMarket (format: "quantity fullName" per line)
  const generateWantListString = (): string => {
    return missingCards
      .map((mc) => {
        // Use English translation for CardMarket compatibility
        const englishTranslation = mc.deckCard.card.translations?.find(tr => tr.language === 'en');
        const fullName = englishTranslation?.fullName || mc.deckCard.card.translations?.[0]?.fullName || 'Unknown Card';
        return `${mc.missing} ${fullName}`;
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

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-6 w-full max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl border border-orange-500/30 animate-scale-in flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
              {t.decks.missingCardsTitle || 'Missing Cards'}
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              {t.decks.missingCardsSummary
                ? t.decks.missingCardsSummary
                    .replace('{cards}', totalCardsNeeded.toString())
                    .replace('{unique}', missingCards.length.toString())
                : `${totalCardsNeeded} cards needed (${missingCards.length} unique)`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-orange-400 text-3xl transition-colors hover:rotate-90 transform duration-200"
          >
            ×
          </button>
        </div>

        {/* Total Price Banner */}
        <div className="bg-orange-900/30 rounded-lg p-3 mb-4 border border-orange-500/30">
          <div className="flex justify-between items-center">
            <span className="text-gray-300 font-medium">
              {t.decks.totalMissingPrice || 'Total estimated price'}
            </span>
            <span className="text-xl font-bold text-orange-400">
              {formatPrice(totalMissingPrice)}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {t.collection?.totalPriceTooltip || 'Estimated price based on CardMarket trend prices (or minimum price if trend unavailable). Shipping fees not included.'}
          </p>
        </div>

        {/* Cards List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {missingCards.map((mc) => {
            const translation = mc.deckCard.card.translations?.find(tr => tr.language === language)
              || mc.deckCard.card.translations?.[0];
            const cardMarketUrl = mc.deckCard.card.cardMarketUrl;

            return (
              <div
                key={mc.deckCard.cardId}
                className="bg-gray-800/50 rounded-lg p-3 border border-gray-700/50 hover:border-orange-500/30 transition-colors"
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
                        {formatSetReference(mc.deckCard.card.setCode)} #{formatCardNumber(mc.deckCard.card.number, mc.deckCard.card.variant)}
                      </span>
                    </div>

                    {/* Quantity and Price Row */}
                    <div className="flex items-center gap-4 mt-1 text-sm">
                      <span className="text-orange-400 font-medium">
                        ×{mc.missing} {mc.missing === 1 ? (t.decks?.missingSingular || 'missing') : (t.decks?.missingPlural || 'missing')}
                      </span>
                      {mc.unitPrice !== null && (
                        <span className="text-gray-400">
                          ({formatPrice(mc.unitPrice)} {t.decks.perCard || 'each'})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price and CardMarket Link */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {mc.totalPrice !== null && (
                      <span className="text-amber-400 font-bold">
                        {formatPrice(mc.totalPrice)}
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

          {missingCards.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              {t.decks.noMissingCards || 'No missing cards!'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-gray-700 space-y-3">
          {/* CardMarket Want List Copy Section */}
          {missingCards.length > 0 && (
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
                    {t.decks.copyToWantListSuccess || 'List copied!'}
                  </>
                ) : (
                  <>
                    <Copy size={18} />
                    {t.decks.copyToWantList || 'Copy for CardMarket'}
                  </>
                )}
              </button>
              <div className="flex items-start gap-2 text-xs text-gray-400">
                <Info size={14} className="flex-shrink-0 mt-0.5" />
                <span>
                  {t.decks.copyToWantListInfo || 'Paste the content into a CardMarket want list by clicking "Add a decklist" to add all missing cards.'}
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

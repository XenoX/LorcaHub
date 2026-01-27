import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ShareModal } from '@/components/common/ShareModal';
import { UserCardCollection } from '@/types/collection.types';
import { sortColors } from '@/components/cards/ColorIcon';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import { BulkAddModal } from '@/components/collection/BulkAddModal';
import { ListPriceModal } from '@/components/collection/ListPriceModal';
import { RaritiesFilter } from '@/components/collection/filters/RaritiesFilter';
import { Card, CardRarity } from '@/types/card.types';


// Helper to get card trend prices for a language (with fallback to low prices if trend is 0)
const getCardPrices = (card: Card, language: string) => {
  const prices = card.cardMarketPrices?.find(p => p.language === language) || card.cardMarketPrices?.[0];
  const trend = prices?.trend ?? null;
  const trendFoil = prices?.trendFoil ?? null;
  const low = prices?.low ?? null;
  const lowFoil = prices?.lowFoil ?? null;

  return {
    trend: (trend !== null && Number(trend) > 0) ? trend : low,
    trendFoil: (trendFoil !== null && Number(trendFoil) > 0) ? trendFoil : lowFoil,
  };
};

// CardMarket language codes
const CARDMARKET_LANGUAGE_CODES: Record<string, number> = {
  en: 1,
  fr: 2,
  de: 3,
  it: 5,
};

// Helper to get CardMarket URL with language parameter
const getCardMarketUrlWithLanguage = (url: string, language: string): string => {
  const langCode = CARDMARKET_LANGUAGE_CODES[language] || 1;
  // Replace /en/ path with the appropriate language for fr, de, it
  const urlPath = ['fr', 'de', 'it'].includes(language)
    ? url.replace('/en/', `/${language}/`)
    : url;
  const urlObj = new URL(urlPath);
  urlObj.searchParams.set('language', langCode.toString());
  return urlObj.toString();
};

// Component for a single card with loading state
function WishlistCardItem({
  item,
  onCardClick,
  onQuantityChange,
  getCardInfo,
  getColorHex,
  language,
  formatPrice,
}: {
  item: UserCardCollection;
  onCardClick: (card: Card) => void;
  onQuantityChange: (item: UserCardCollection, delta: number, isFoil: boolean) => void;
  getCardInfo: (item: UserCardCollection) => { name: string; fullName: string; imageUrl: string };
  getColorHex: (color: string) => string;
  language: string;
  formatPrice: (price: number | null | undefined) => string | null;
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const cardInfo = getCardInfo(item);
  const hasColors = item.card.colors && item.card.colors.length > 0;
  const colors = hasColors ? sortColors(item.card.colors) : [];
  const isMultiColor = colors.length > 1;

  // Determine border color: black if no colors, otherwise card color(s)
  const getBorderStyle = () => {
    if (!hasColors) return '#000000';
    if (isMultiColor) return `linear-gradient(135deg, ${colors.map(getColorHex).join(', ')})`;
    return getColorHex(colors[0]);
  };

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: getBorderStyle(),
        padding: '3px',
      }}
    >
      <div className="bg-gray-800 rounded-lg overflow-hidden">
        <div className="relative aspect-[5/7]">
          {/* Placeholder skeleton */}
          {!imageLoaded && (
            <div className="absolute inset-0 bg-gray-700 animate-pulse flex items-center justify-center rounded-t-lg">
              <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          <img
            src={cardInfo.imageUrl}
            alt={cardInfo.name}
            className="absolute inset-0 w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
            loading="lazy"
            onClick={() => onCardClick(item.card)}
            onLoad={() => setImageLoaded(true)}
          />
          {/* Price badge */}
          {(() => {
            const prices = getCardPrices(item.card, language);
            const normalTotal = prices.trend !== null && item.wishQuantity > 0 ? prices.trend * item.wishQuantity : null;
            const foilTotal = prices.trendFoil !== null && item.wishFoilQuantity > 0 ? prices.trendFoil * item.wishFoilQuantity : null;
            const cardTotal = (normalTotal || 0) + (foilTotal || 0);
            if (cardTotal > 0) {
              return item.card.cardMarketUrl ? (
                <a
                  href={getCardMarketUrlWithLanguage(item.card.cardMarketUrl, language)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-1 bg-black/75 backdrop-blur-sm rounded-md text-sm text-amber-400 font-semibold hover:bg-black/90 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {formatPrice(cardTotal)}
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ) : (
                <span className="absolute top-1.5 right-1.5 px-2 py-1 bg-black/75 backdrop-blur-sm rounded-md text-sm text-amber-400 font-semibold">
                  {formatPrice(cardTotal)}
                </span>
              );
            }
            return null;
          })()}
        </div>

        {/* Card name and quantity controls below card */}
        <div className="p-2">
          <p className="text-white text-xs font-medium truncate mb-2" title={cardInfo.fullName}>
            {cardInfo.fullName}
          </p>
          <div className="flex items-center justify-between">
            {/* Normal quantity - only show if card has non-foil version */}
            {item.card.hasNonFoil && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onQuantityChange(item, -1, false)}
                  disabled={item.wishQuantity <= 0}
                  className="w-6 h-6 flex items-center justify-center bg-gray-700 hover:bg-gray-600 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  −
                </button>
                <span className="w-6 text-center text-white text-sm font-bold">
                  {item.wishQuantity}
                </span>
                <button
                  onClick={() => onQuantityChange(item, 1, false)}
                  className="w-6 h-6 flex items-center justify-center bg-gray-700 hover:bg-gray-600 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  +
                </button>
              </div>
            )}

            {/* Foil quantity - only show if card has foil version */}
            {item.card.hasFoil && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onQuantityChange(item, -1, true)}
                  disabled={item.wishFoilQuantity <= 0}
                  className="w-6 h-6 flex items-center justify-center bg-gradient-to-r from-purple-500/50 via-blue-500/50 to-emerald-500/50 hover:from-purple-500/70 hover:via-blue-500/70 hover:to-emerald-500/70 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  −
                </button>
                <span className="w-6 text-center text-white text-sm font-bold">
                  {item.wishFoilQuantity}
                </span>
                <button
                  onClick={() => onQuantityChange(item, 1, true)}
                  className="w-6 h-6 flex items-center justify-center bg-gradient-to-r from-purple-500/50 via-blue-500/50 to-emerald-500/50 hover:from-purple-500/70 hover:via-blue-500/70 hover:to-emerald-500/70 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WishlistTab() {
  const { t, language } = useLanguage();
  const { formatPrice } = useCurrency();
  const { user, toggleWishlistVisibility } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRarities, setSelectedRarities] = useState<CardRarity[]>([]);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isBulkAddModalOpen, setIsBulkAddModalOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);

  const wishlistUrl = user ? `${window.location.origin}/collection/public/${user.id}/wishlist` : '';

  // Fetch wishlist
  const { data: wishlist, isLoading, isError, refetch } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => collectionService.getUserWishlist(),
    staleTime: 30000,
  });

  // Mutation for updating wishlist quantities
  const updateMutation = useMutation({
    mutationFn: ({ cardId, wishQuantity, wishFoilQuantity }: { cardId: string; wishQuantity: number; wishFoilQuantity: number }) =>
      collectionService.updateWishlistQuantity(cardId, wishQuantity, wishFoilQuantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  // Mutation for batch updating wishlist quantities
  const batchMutation = useMutation({
    mutationFn: (updates: Array<{ cardId: string; delta: number; foilDelta: number }>) =>
      collectionService.batchUpdateWishlistQuantities(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  // Toggle visibility
  const handleToggleVisibility = async () => {
    try {
      setIsTogglingVisibility(true);
      await toggleWishlistVisibility(!user?.isPublicWishlist);
    } catch (error) {
      console.error('Error toggling wishlist visibility:', error);
    } finally {
      setIsTogglingVisibility(false);
    }
  };

  // Get card display info
  const getCardInfo = (item: UserCardCollection) => {
    const translation = item.card.translations?.find(t => t.language === language) || item.card.translations?.[0];
    return {
      name: translation?.name || 'Unknown',
      fullName: translation?.fullName || translation?.name || 'Unknown',
      imageUrl: translation?.imageUrl || item.card.imageUrl,
    };
  };

  // Get color hex for border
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

  // Filter wishlist by search query and rarity
  const filteredWishlist = wishlist?.filter((item: UserCardCollection) => {
    // Search filter
    if (searchQuery) {
      const cardInfo = getCardInfo(item);
      if (!cardInfo.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
    }
    // Rarity filter
    if (selectedRarities.length > 0) {
      if (!selectedRarities.includes(item.card.rarity as CardRarity)) {
        return false;
      }
    }
    return true;
  }) || [];

  // Handle quantity change
  const handleQuantityChange = (item: UserCardCollection, delta: number, isFoil: boolean) => {
    const newWishQuantity = isFoil ? item.wishQuantity : Math.max(0, item.wishQuantity + delta);
    const newWishFoilQuantity = isFoil ? Math.max(0, item.wishFoilQuantity + delta) : item.wishFoilQuantity;
    updateMutation.mutate({
      cardId: item.card.id,
      wishQuantity: newWishQuantity,
      wishFoilQuantity: newWishFoilQuantity,
    });
  };

  // Handler for batch +1/-1 on all filtered cards
  const handleBatchUpdate = (amount: number, isFoil: boolean) => {
    if (filteredWishlist.length === 0) return;

    const updates = filteredWishlist.map((item: UserCardCollection) => ({
      cardId: item.card.id,
      delta: isFoil ? 0 : amount,
      foilDelta: isFoil ? amount : 0,
    }));
    batchMutation.mutate(updates);
  };

  // Handle clear wishlist
  const handleClearWishlist = async () => {
    try {
      setIsClearing(true);
      await collectionService.clearWishlist();
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      setIsClearConfirmOpen(false);
    } catch (error) {
      console.error('Error clearing wishlist:', error);
    } finally {
      setIsClearing(false);
    }
  };

  const hasCards = wishlist && wishlist.length > 0;

  return (
    <div className="space-y-4">
      {/* SECTION 1: Stats + Actions */}
      {hasCards && (
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Stats à gauche */}
            <div className="text-sm text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <span className="text-white font-semibold">
                  {wishlist.reduce((sum: number, item: UserCardCollection) => sum + item.wishQuantity + item.wishFoilQuantity, 0)}
                </span> {t.collection?.cards || 'cartes'} (<span className="text-white font-semibold">{wishlist.length}</span> {t.collection?.uniqueCards || 'uniques'})
              </span>
              {(() => {
                const totalPrice = wishlist.reduce((sum: number, item: UserCardCollection) => {
                  const prices = getCardPrices(item.card, language);
                  const normalTotal = prices.trend !== null ? prices.trend * item.wishQuantity : 0;
                  const foilTotal = prices.trendFoil !== null ? prices.trendFoil * item.wishFoilQuantity : 0;
                  return sum + normalTotal + foilTotal;
                }, 0);
                if (totalPrice > 0) {
                  return (
                    <button
                      onClick={() => setIsPriceModalOpen(true)}
                      className="text-amber-400 font-semibold cursor-pointer border-b border-dashed border-amber-400/50 hover:text-amber-300 hover:border-amber-300/50 transition-colors"
                    >
                      {t.collection?.totalPrice || 'Total'} : {formatPrice(totalPrice)}
                    </button>
                  );
                }
                return null;
              })()}
            </div>

            {/* Actions à droite */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Boutons d'action */}
              <button
                onClick={() => setIsBulkAddModalOpen(true)}
                className="flex items-center gap-2 px-2 lg:px-3 py-1.5 rounded-lg text-sm font-semibold transition bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white"
                title={t.collection?.bulkAdd?.buttonWishlist || 'Add cards'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span className="hidden lg:inline">{t.collection?.bulkAdd?.buttonWishlist || 'Add cards'}</span>
              </button>

              <button
                onClick={() => setIsClearConfirmOpen(true)}
                className="flex items-center gap-2 px-2 lg:px-3 py-1.5 rounded-lg text-sm font-semibold transition border-2 border-pink-600 text-pink-400 hover:bg-pink-600 hover:text-white"
                title={t.collection?.clearWishlist || 'Clear'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="hidden lg:inline">{t.collection?.clearWishlist || 'Clear'}</span>
              </button>

              {/* Séparateur vertical */}
              <div className="h-6 w-px bg-gray-600 hidden sm:block" />

              {/* Visibilité */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400 hidden sm:inline">
                  {t.collection?.public || 'Public'}
                </span>
                <button
                  onClick={handleToggleVisibility}
                  disabled={isTogglingVisibility}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    user?.isPublicWishlist ? 'bg-pink-600' : 'bg-gray-600'
                  } ${isTogglingVisibility ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      user?.isPublicWishlist ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
                {user?.isPublicWishlist && (
                  <button
                    onClick={() => setIsShareModalOpen(true)}
                    className="flex items-center gap-2 px-2 lg:px-3 py-1.5 rounded-lg text-sm font-semibold transition bg-pink-600 hover:bg-pink-700 text-white"
                    title={t.collection?.shareButton || 'Share'}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    <span className="hidden lg:inline">{t.collection?.shareButton || 'Share'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Filtres + Batch */}
      {hasCards && (
        <div className="space-y-3">
          {/* Recherche + Raretés */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Recherche */}
            <div className="relative flex-shrink-0 lg:w-64">
              <input
                type="text"
                placeholder={t.collection?.searchCards || 'Search cards...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 pr-10 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-pink-500"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 hover:text-white transition-colors"
                >
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Raretés */}
            <div className="flex items-center gap-3 flex-wrap">
              <RaritiesFilter
                value={selectedRarities}
                onChange={setSelectedRarities}
              />
              {(selectedRarities.length > 0 || searchQuery) && (
                <button
                  onClick={() => { setSelectedRarities([]); setSearchQuery(''); }}
                  className="text-xs text-gray-400 hover:text-white transition"
                >
                  {t.collection?.bulkAdd?.deselectAll || 'Clear'}
                </button>
              )}
            </div>
          </div>

          {/* Batch controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-gray-700/50">
            <span className="text-sm text-gray-400">
              {(t.collection?.batchUpdateMessage || 'Modifies the {count} card(s) displayed below').replace('{count}', String(filteredWishlist.length))}
            </span>
            <div className="flex items-center gap-4">
              {/* Normal quantity buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleBatchUpdate(-1, false)}
                  disabled={batchMutation.isPending}
                  className="w-8 h-8 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gray-700 hover:bg-gray-600"
                >
                  −
                </button>
                <span className="px-2 text-xs font-medium text-gray-300">
                  {t.collection?.batchQuantity || 'Qty'}
                </span>
                <button
                  onClick={() => handleBatchUpdate(1, false)}
                  disabled={batchMutation.isPending}
                  className="w-8 h-8 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gray-700 hover:bg-gray-600"
                >
                  +
                </button>
              </div>
              {/* Foil quantity buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleBatchUpdate(-1, true)}
                  disabled={batchMutation.isPending}
                  className="w-8 h-8 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gradient-to-r from-purple-500/40 via-blue-500/40 to-emerald-500/40 hover:from-purple-500/50 hover:via-blue-500/50 hover:to-emerald-500/50"
                >
                  −
                </button>
                <span className="px-2 text-xs font-medium text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400">
                  {t.collection?.batchFoil || 'Foil'}
                </span>
                <button
                  onClick={() => handleBatchUpdate(1, true)}
                  disabled={batchMutation.isPending}
                  className="w-8 h-8 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gradient-to-r from-purple-500/40 via-blue-500/40 to-emerald-500/40 hover:from-purple-500/50 hover:via-blue-500/50 hover:to-emerald-500/50"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12">
          <LoadingSpinner size="lg" text={t.cardList?.loading} />
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="text-center py-12">
          <div className="text-red-400 text-xl mb-4">{t.cardList?.error}</div>
          <button
            onClick={() => refetch()}
            className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white rounded-lg font-semibold transition"
          >
            {t.cardList?.refresh}
          </button>
        </div>
      )}

      {/* Empty state - list is empty */}
      {!isLoading && !isError && !hasCards && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">
            <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <div className="text-gray-400 text-xl mb-2">
            {t.collection?.emptyWishlist || 'Votre liste de souhaits est vide'}
          </div>
          <p className="text-gray-500 text-sm mb-6">
            {t.collection?.wishlistHint || 'Ajoutez des cartes depuis une page de chapitre'}
          </p>
          <button
            onClick={() => setIsBulkAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            {t.collection?.bulkAdd?.buttonWishlist || 'Add cards'}
          </button>
        </div>
      )}

      {/* No results state - list has cards but filter returns nothing */}
      {!isLoading && !isError && hasCards && filteredWishlist.length === 0 && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">
            <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="text-gray-400 text-xl mb-2">
            {t.collection?.noSearchResults || 'No cards match your search'}
          </div>
          <p className="text-gray-500 text-sm">
            {t.filters?.search?.noResults || 'Try different filters'}
          </p>
        </div>
      )}

      {/* SECTION 3: Card grid */}
      {!isLoading && !isError && filteredWishlist.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredWishlist.map((item: UserCardCollection) => (
            <WishlistCardItem
              key={item.id}
              item={item}
              onCardClick={setSelectedCard}
              onQuantityChange={handleQuantityChange}
              getCardInfo={getCardInfo}
              getColorHex={getColorHex}
              language={language}
              formatPrice={formatPrice}
            />
          ))}
        </div>
      )}

      {/* Card Details Modal */}
      <CardDetailsModal card={selectedCard} onClose={() => setSelectedCard(null)} />

      {/* Share Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        url={wishlistUrl}
        title={t.collection?.publicWishlistTitle || 'Share Wishlist'}
        shareMessage={t.collection?.shareTwitterMessage || 'Check out my Lorcana wishlist!'}
        accentColor="pink"
        cards={wishlist}
        listType="wishlist"
      />

      {/* Bulk Add Modal */}
      <BulkAddModal
        isOpen={isBulkAddModalOpen}
        onClose={() => setIsBulkAddModalOpen(false)}
        mode="wishlist"
        onSuccess={() => refetch()}
      />

      {/* Clear Confirmation Modal */}
      {isClearConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">
              {t.collection?.clearConfirmTitle || 'Clear the list?'}
            </h3>
            <p className="text-gray-300 mb-6">
              {t.collection?.clearConfirmWishlist || 'Are you sure you want to clear your wishlist? This action cannot be undone.'}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsClearConfirmOpen(false)}
                disabled={isClearing}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-gray-700 hover:bg-gray-600 text-white transition"
              >
                {t.collection?.bulkAdd?.cancel || 'Cancel'}
              </button>
              <button
                onClick={handleClearWishlist}
                disabled={isClearing}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-50"
              >
                {isClearing ? (t.collection?.clearing || 'Clearing...') : (t.collection?.confirm || 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Price Details Modal */}
      {wishlist && (
        <ListPriceModal
          isOpen={isPriceModalOpen}
          onClose={() => setIsPriceModalOpen(false)}
          items={wishlist}
          mode="wishlist"
          totalPrice={wishlist.reduce((sum: number, item: UserCardCollection) => {
            const prices = getCardPrices(item.card, language);
            const normalTotal = prices.trend !== null ? prices.trend * item.wishQuantity : 0;
            const foilTotal = prices.trendFoil !== null ? prices.trendFoil * item.wishFoilQuantity : 0;
            return sum + normalTotal + foilTotal;
          }, 0)}
        />
      )}
    </div>
  );
}

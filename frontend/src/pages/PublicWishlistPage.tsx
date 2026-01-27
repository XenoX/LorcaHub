import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { collectionService } from '@/services/collectionService';
import { userService } from '@/services/userService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { UserCardCollection } from '@/types/collection.types';
import { sortColors } from '@/components/cards/ColorIcon';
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

export function PublicWishlistPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { formatPrice } = useCurrency();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRarities, setSelectedRarities] = useState<CardRarity[]>([]);

  // Fetch public user profile
  const { data: userProfile } = useQuery({
    queryKey: ['publicUserProfile', userId],
    queryFn: () => {
      if (!userId) throw new Error('User ID is required');
      return userService.getPublicProfile(userId);
    },
    enabled: !!userId,
    retry: false,
  });

  // Fetch public wishlist
  const { data: wishlist, isLoading, isError } = useQuery({
    queryKey: ['publicWishlist', userId],
    queryFn: () => {
      if (!userId) throw new Error('User ID is required');
      return collectionService.getPublicWishlist(userId);
    },
    staleTime: 30000,
    enabled: !!userId,
    retry: false,
  });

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

  // Redirect on error
  if (isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center flex-1">
          <div className="text-6xl mb-4">
            <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">
            {t.collection?.wishlistNotFound || 'Wishlist not found'}
          </h1>
          <p className="text-gray-400 mb-8">
            {t.collection?.wishlistNotFoundMessage || 'This wishlist is either private or doesn\'t exist.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white rounded-lg font-semibold transition"
          >
            {t.collection?.goHome || 'Go Home'}
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-8 flex-1">
        {/* Public Badge */}
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 bg-pink-600 bg-opacity-30 border border-pink-500 rounded-lg text-pink-200 text-sm font-semibold">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {userProfile?.displayName ? (
              <>
                {t.collection?.publicWishlistOf || 'Wishlist of'}
                {' '}
                <Link to={`/profile/${userId}`} className="inline-flex items-center gap-1.5 hover:underline">
                  {userProfile.avatar ? (
                    <img src={userProfile.avatar} alt="" className="w-5 h-5 rounded-full" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-pink-600 flex items-center justify-center text-xs text-white">
                      {userProfile.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  {userProfile.displayName}
                </Link>
                {' '}({t.collection?.readOnly || 'Read-Only'})
              </>
            ) : (t.collection?.publicWishlistTitle || 'Public Wishlist')}
          </span>
        </div>

        {/* Title */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-600">
            {t.collection?.publicWishlistTitle || 'Public Wishlist'}
          </h1>
          <p className="text-xl text-gray-400 mt-2">
            {t.collection?.publicWishlistSubtitle || 'View this user\'s wishlist'}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search */}
            <div className="relative flex-shrink-0 lg:w-64">
              <input
                type="text"
                placeholder={t.collection?.searchCards || 'Search cards...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-pink-500"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Rarities */}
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
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList?.loading} />
          </div>
        )}

        {/* Stats - above grid */}
        {!isLoading && wishlist && wishlist.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-4 text-sm text-gray-400">
            <span>
              {t.collection?.totalCards || 'Total cartes'}: <span className="text-white font-semibold">{wishlist.reduce((sum: number, item: UserCardCollection) => sum + item.wishQuantity + item.wishFoilQuantity, 0)}</span>
            </span>
            <span>
              {t.collection?.uniqueCards || 'Cartes uniques'}: <span className="text-white font-semibold">{wishlist.length}</span>
            </span>
            {(() => {
              const totalPrice = wishlist.reduce((sum: number, item: UserCardCollection) => {
                const prices = getCardPrices(item.card, language);
                const normalTotal = prices.trend !== null ? Number(prices.trend) * item.wishQuantity : 0;
                const foilTotal = prices.trendFoil !== null ? Number(prices.trendFoil) * item.wishFoilQuantity : 0;
                return sum + normalTotal + foilTotal;
              }, 0);
              if (totalPrice > 0) {
                return (
                  <span className="text-amber-400 font-semibold">
                    {t.collection?.totalPrice || 'Total'} : {formatPrice(totalPrice)}
                  </span>
                );
              }
              return null;
            })()}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filteredWishlist.length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">
              <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div className="text-gray-400 text-xl mb-2">
              {searchQuery
                ? (t.collection?.noSearchResults || 'No cards match your search')
                : (t.collection?.emptyWishlist || 'This wishlist is empty')}
            </div>
          </div>
        )}

        {/* Card grid */}
        {!isLoading && filteredWishlist.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredWishlist.map((item: UserCardCollection) => {
              const cardInfo = getCardInfo(item);
              const colors = item.card.colors && item.card.colors.length > 0 ? sortColors(item.card.colors) : ['Amber'];
              const isMultiColor = colors.length > 1;
              const prices = getCardPrices(item.card, language);
              const normalTotal = prices.trend !== null && item.wishQuantity > 0 ? Number(prices.trend) * item.wishQuantity : null;
              const foilTotal = prices.trendFoil !== null && item.wishFoilQuantity > 0 ? Number(prices.trendFoil) * item.wishFoilQuantity : null;
              const cardTotal = (normalTotal || 0) + (foilTotal || 0);

              return (
                <div
                  key={item.id}
                  className="rounded-xl overflow-hidden"
                  style={{
                    background: isMultiColor
                      ? `linear-gradient(135deg, ${colors.map(getColorHex).join(', ')})`
                      : getColorHex(colors[0]),
                    padding: '3px',
                  }}
                >
                  <div className="bg-gray-800 rounded-lg overflow-hidden">
                    <Link to={`/cards/${item.card.id}`} className="block group relative">
                      <img
                        src={cardInfo.imageUrl}
                        alt={cardInfo.name}
                        className="w-full aspect-[5/7] object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      {/* Price badge */}
                      {cardTotal > 0 && (
                        item.card.cardMarketUrl ? (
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
                        )
                      )}
                    </Link>
                    {/* Card name and read-only quantity display below card */}
                    <div className="p-2">
                      <p className="text-white text-xs font-medium truncate mb-2" title={cardInfo.fullName}>
                        {cardInfo.fullName}
                      </p>
                      <div className="flex items-center justify-between">
                        {/* Normal quantity */}
                        <div className="flex items-center gap-1 bg-gray-700/50 rounded px-2 py-1">
                          <span className="text-gray-400 text-xs">{t.collection?.normalQuantity || 'Normal'}:</span>
                          <span className="text-white text-sm font-bold">{item.wishQuantity}</span>
                        </div>
                        {/* Foil quantity */}
                        <div className="flex items-center gap-1 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 rounded px-2 py-1">
                          <span className="text-gray-300 text-xs">{t.collection?.foil || 'Foil'}:</span>
                          <span className="text-white text-sm font-bold">{item.wishFoilQuantity}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      <Footer />
    </div>
  );
}

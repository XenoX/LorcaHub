import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ShareModal } from '@/components/common/ShareModal';
import { UserCardCollection } from '@/types/collection.types';
import { sortColors } from '@/components/cards/ColorIcon';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import type { Card } from '@/types/card.types';

// Component for a single card with loading state
function TradeCardItem({
  item,
  onCardClick,
  onQuantityChange,
  getCardInfo,
  getColorHex,
}: {
  item: UserCardCollection;
  onCardClick: (card: Card) => void;
  onQuantityChange: (item: UserCardCollection, delta: number, isFoil: boolean) => void;
  getCardInfo: (item: UserCardCollection) => { name: string; fullName: string; imageUrl: string };
  getColorHex: (color: string) => string;
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const cardInfo = getCardInfo(item);
  const colors = item.card.colors && item.card.colors.length > 0 ? sortColors(item.card.colors) : ['Amber'];
  const isMultiColor = colors.length > 1;

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: isMultiColor
          ? `linear-gradient(135deg, ${colors.map(getColorHex).join(', ')})`
          : getColorHex(colors[0]),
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
                  disabled={item.tradeQuantity <= 0}
                  className="w-6 h-6 flex items-center justify-center bg-gray-700 hover:bg-gray-600 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  −
                </button>
                <span className="w-6 text-center text-white text-sm font-bold">
                  {item.tradeQuantity}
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
                  disabled={item.tradeFoilQuantity <= 0}
                  className="w-6 h-6 flex items-center justify-center bg-gradient-to-r from-purple-500/50 via-blue-500/50 to-emerald-500/50 hover:from-purple-500/70 hover:via-blue-500/70 hover:to-emerald-500/70 disabled:opacity-50 rounded text-white text-sm font-bold"
                >
                  −
                </button>
                <span className="w-6 text-center text-white text-sm font-bold">
                  {item.tradeFoilQuantity}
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

export function ForTradeTab() {
  const { t, language } = useLanguage();
  const { user, toggleTradeVisibility } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  const tradeUrl = user ? `${window.location.origin}/collection/public/${user.id}/trade` : '';

  // Fetch trade list
  const { data: tradeList, isLoading, isError, refetch } = useQuery({
    queryKey: ['tradeList'],
    queryFn: () => collectionService.getUserTradeList(),
    staleTime: 30000,
  });

  // Mutation for updating trade quantities
  const updateMutation = useMutation({
    mutationFn: ({ cardId, tradeQuantity, tradeFoilQuantity }: { cardId: string; tradeQuantity: number; tradeFoilQuantity: number }) =>
      collectionService.updateTradeQuantity(cardId, tradeQuantity, tradeFoilQuantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tradeList'] });
    },
  });

  // Toggle visibility
  const handleToggleVisibility = async () => {
    try {
      setIsTogglingVisibility(true);
      await toggleTradeVisibility(!user?.isPublicForTrade);
    } catch (error) {
      console.error('Error toggling trade visibility:', error);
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

  // Filter trade list by search query
  const filteredTradeList = tradeList?.filter((item: UserCardCollection) => {
    if (!searchQuery) return true;
    const cardInfo = getCardInfo(item);
    return cardInfo.name.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  // Handle quantity change
  const handleQuantityChange = (item: UserCardCollection, delta: number, isFoil: boolean) => {
    const newTradeQuantity = isFoil ? item.tradeQuantity : Math.max(0, item.tradeQuantity + delta);
    const newTradeFoilQuantity = isFoil ? Math.max(0, item.tradeFoilQuantity + delta) : item.tradeFoilQuantity;
    updateMutation.mutate({
      cardId: item.card.id,
      tradeQuantity: newTradeQuantity,
      tradeFoilQuantity: newTradeFoilQuantity,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with visibility toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder={t.collection?.searchPlaceholder || 'Search cards...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 pl-10 pr-10 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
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

        {/* Visibility toggle and share */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400">
              {t.collection?.publicForTrade || 'Public trade list'}
            </span>
            <button
              onClick={handleToggleVisibility}
              disabled={isTogglingVisibility}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                user?.isPublicForTrade ? 'bg-green-600' : 'bg-gray-600'
              } ${isTogglingVisibility ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  user?.isPublicForTrade ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          {/* Share button - only visible when public */}
          {user?.isPublicForTrade && (
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition bg-green-600 hover:bg-green-700 text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              {t.collection?.shareButton || 'Partager'}
            </button>
          )}
        </div>
      </div>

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
            className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition"
          >
            {t.cardList?.refresh}
          </button>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && filteredTradeList.length === 0 && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">
            <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
          <div className="text-gray-400 text-xl mb-2">
            {searchQuery
              ? t.collection?.noSearchResults || 'No cards match your search'
              : t.collection?.noForTradeItems || 'Your trade list is empty'}
          </div>
          <p className="text-gray-500 text-sm">
            {t.collection?.forTradeHint || 'Add cards from any chapter page'}
          </p>
        </div>
      )}

      {/* Stats - above grid */}
      {!isLoading && !isError && tradeList && tradeList.length > 0 && (
        <div className="flex flex-wrap gap-4 text-sm text-gray-400">
          <span>
            {t.collection?.totalCards || 'Total cartes'}: <span className="text-white font-semibold">{tradeList.reduce((sum: number, item: UserCardCollection) => sum + item.tradeQuantity + item.tradeFoilQuantity, 0)}</span>
          </span>
          <span>
            {t.collection?.uniqueCards || 'Cartes uniques'}: <span className="text-white font-semibold">{tradeList.length}</span>
          </span>
        </div>
      )}

      {/* Card grid */}
      {!isLoading && !isError && filteredTradeList.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredTradeList.map((item: UserCardCollection) => (
            <TradeCardItem
              key={item.id}
              item={item}
              onCardClick={setSelectedCard}
              onQuantityChange={handleQuantityChange}
              getCardInfo={getCardInfo}
              getColorHex={getColorHex}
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
        url={tradeUrl}
        title={t.collection?.publicForTradeTitle || 'Share Trade List'}
        shareMessage={t.collection?.shareTwitterMessage || 'Check out my Lorcana trade list!'}
        accentColor="green"
        cards={tradeList}
        listType="trade"
      />
    </div>
  );
}

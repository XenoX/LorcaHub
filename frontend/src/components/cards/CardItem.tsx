import { useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Card } from '../../types/card.types';
import { useProxy } from '../../contexts/ProxyContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { collectionService } from '../../services/collectionService';
import { LongPressPreview } from '../gestures/LongPressPreview';
import { ExternalLink, Loader2, Heart } from 'lucide-react';
import { sortColors } from './ColorIcon';

interface CardItemProps {
  card: Card;
  onClick?: (card: Card) => void;
}

export function CardItem({ card, onClick }: CardItemProps) {
  const { addCard, removeCard, isSelected } = useProxy();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [imageLoaded, setImageLoaded] = useState(false);

  // Fetch wishlist status for this card
  const { data: cardCollectionInfo } = useQuery({
    queryKey: ['cardCollection', card.id],
    queryFn: () => collectionService.getCardWithCollectionInfo(card.id),
    enabled: isAuthenticated,
    staleTime: 30000,
  });

  const isInWishlist = (cardCollectionInfo?.wishQuantity || 0) + (cardCollectionInfo?.wishFoilQuantity || 0) > 0;

  // Mutation for toggling wishlist
  const wishlistMutation = useMutation({
    mutationFn: async () => {
      if (isInWishlist) {
        // Remove from wishlist
        return collectionService.updateWishlistQuantity(card.id, 0, 0);
      } else {
        // Add to wishlist with quantity 1
        return collectionService.updateWishlistQuantity(card.id, 1, 0);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cardCollection', card.id] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });

      const translation = card.translations?.[0];
      const cardName = translation?.fullName || 'Card';

      if (isInWishlist) {
        showToast(
          t.collection?.wishlistToast?.removed?.replace('{card}', cardName) || `${cardName} removed from wishlist`,
          'info',
          3000,
          { imageUrl: translation?.imageUrl }
        );
      } else {
        showToast(
          t.collection?.wishlistToast?.added?.replace('{card}', cardName) || `${cardName} added to wishlist`,
          'success',
          3000,
          { imageUrl: translation?.imageUrl }
        );
      }
    },
  });

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) return;
    wishlistMutation.mutate();
  };

  // Callback ref to handle cached images immediately when component mounts
  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalHeight > 0) {
      setImageLoaded(true);
    }
  }, []);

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

  const handleAddToProxy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selected) {
      removeCard(card.id);
    } else {
      addCard(card.id, 1);
    }
  };

  const handleOpenInNewTab = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`/cards/${card.id}`, '_blank');
  };

  const selected = isSelected(card.id);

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

  const colors = card.colors && card.colors.length > 0 ? sortColors(card.colors) : ['Amber'];
  const isMultiColor = colors.length > 1;

  // Preview content for long press
  const previewContent = (
    <img
      src={translation.imageUrl}
      alt={translation.fullName}
      className="max-w-[85vw] max-h-[75vh] rounded-xl shadow-2xl"
    />
  );

  if (isMultiColor) {
    const gradientColors = colors.map(getColorHex).join(', ');
    return (
      <LongPressPreview previewContent={previewContent}>
      <div
        className={`w-full relative cursor-pointer rounded-xl overflow-hidden group transform transition-all duration-300 hover:scale-105 hover:shadow-2xl ${selected ? 'ring-4 ring-green-500' : ''}`}
        onClick={handleClick}
      >
        {/* Placeholder with fade-out animation */}
        <div
          className={`absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl flex items-center justify-center z-10 transition-opacity duration-500 ${
            imageLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100 animate-pulse'
          }`}
        >
          <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
        </div>
        {/* Image with fade-in animation */}
        <img
          ref={handleImgRef}
          src={translation.imageUrl}
          alt={translation.fullName}
          className={`w-full object-contain rounded-xl transition-opacity duration-500 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
        />
        {/* Spotlight shine effect on hover */}
        <div
          className="absolute inset-0 rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `linear-gradient(
              105deg,
              transparent 35%,
              rgba(255, 255, 255, 0.15) 42%,
              rgba(255, 255, 255, 0.3) 50%,
              rgba(255, 255, 255, 0.15) 58%,
              transparent 65%
            )`,
          }}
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
        {/* Action buttons - top right */}
        <div className="absolute top-2 right-2 flex gap-1">
          {/* Wishlist button */}
          {isAuthenticated && (
            <button
              onClick={handleWishlistToggle}
              disabled={wishlistMutation.isPending}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
                isInWishlist
                  ? 'bg-pink-500 opacity-100 scale-100'
                  : 'bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-pink-500 hover:scale-110'
              } shadow-lg`}
              aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart
                className={`w-6 h-6 ${isInWishlist ? 'text-white fill-white' : 'text-white'}`}
              />
            </button>
          )}
          {/* Open in new tab button */}
          <button
            onClick={handleOpenInNewTab}
            className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-gray-600 hover:scale-110 shadow-lg"
            aria-label="Open in new tab"
          >
            <ExternalLink className="w-6 h-6 text-white" />
          </button>
          {/* Proxy add button */}
          <button
            onClick={handleAddToProxy}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
              selected
                ? 'bg-green-500 opacity-100 scale-100'
                : 'bg-purple-600 opacity-0 group-hover:opacity-100 hover:bg-purple-500 hover:scale-110'
            } shadow-lg`}
            aria-label={selected ? "Remove from proxy list" : "Add to proxy list"}
          >
            {selected ? (
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
            )}
          </button>
        </div>
      </div>
      </LongPressPreview>
    );
  }

  // Single color
  const ringColor = getColorHex(colors[0]);
  return (
    <LongPressPreview previewContent={previewContent}>
    <div
      className={`w-full relative cursor-pointer rounded-xl hover:ring-4 transition-all duration-300 overflow-hidden transform hover:scale-105 hover:shadow-2xl group ${selected ? 'ring-4 ring-green-500' : ''}`}
      style={{ '--tw-ring-color': ringColor } as React.CSSProperties}
      onClick={handleClick}
    >
      {/* Placeholder with fade-out animation */}
      <div
        className={`absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl flex items-center justify-center z-10 transition-opacity duration-500 ${
          imageLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100 animate-pulse'
        }`}
      >
        <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
      </div>
      {/* Image with fade-in animation */}
      <img
        ref={handleImgRef}
        src={translation.imageUrl}
        alt={translation.fullName}
        className={`w-full object-contain rounded-xl transition-opacity duration-500 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        loading="lazy"
        onLoad={() => setImageLoaded(true)}
      />
      {/* Spotlight shine effect on hover */}
      <div
        className="absolute inset-0 rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `linear-gradient(
            105deg,
            transparent 35%,
            rgba(255, 255, 255, 0.15) 42%,
            rgba(255, 255, 255, 0.3) 50%,
            rgba(255, 255, 255, 0.15) 58%,
            transparent 65%
          )`,
        }}
      />
      {/* Action buttons - top right */}
      <div className="absolute top-2 right-2 flex gap-1">
        {/* Wishlist button */}
        {isAuthenticated && (
          <button
            onClick={handleWishlistToggle}
            disabled={wishlistMutation.isPending}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
              isInWishlist
                ? 'bg-pink-500 opacity-100 scale-100'
                : 'bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-pink-500 hover:scale-110'
            } shadow-lg`}
            aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={`w-6 h-6 ${isInWishlist ? 'text-white fill-white' : 'text-white'}`}
            />
          </button>
        )}
        {/* Open in new tab button */}
        <button
          onClick={handleOpenInNewTab}
          className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-gray-600 hover:scale-110 shadow-lg"
          aria-label="Open in new tab"
        >
          <ExternalLink className="w-6 h-6 text-white" />
        </button>
        {/* Proxy add button */}
        <button
          onClick={handleAddToProxy}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
            selected
              ? 'bg-green-500 opacity-100 scale-100'
              : 'bg-purple-600 opacity-0 group-hover:opacity-100 hover:bg-purple-500 hover:scale-110'
          } shadow-lg`}
          aria-label={selected ? "Remove from proxy list" : "Add to proxy list"}
        >
          {selected ? (
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
          )}
        </button>
      </div>
    </div>
    </LongPressPreview>
  );
}

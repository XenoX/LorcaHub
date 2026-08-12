import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { cardService } from '@/services/cardService';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { ColorIcons } from './ColorIcon';
import { RarityIcon } from './RarityIcon';
import { InkCost } from './InkCost';
import { AlterTargets } from './AlterTargets';
import { CardDecksSection } from './CardDecksSection';
import { ErrataEntry } from './ErrataEntry';
import { useCardErrata } from '@/hooks/useCardErrata';
import strengthIcon from '@/assets/icons/strength.png';
import willpowerIcon from '@/assets/icons/willpower.png';
import loreIcon from '@/assets/icons/lore.png';
import { formatSetReference } from '@/utils/sets';
import { getProxiedImageUrl } from '@/utils/imageProxy';
import type { Card } from '@/types/card.types';

interface CardDetailsModalProps {
  card: Card | null;
  onClose: () => void;
  // Navigation props for deck context
  deckCards?: Card[];
  onNavigate?: (card: Card) => void;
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

// Quantity control component for a single card
interface CardQuantityControlProps {
  cardId: string;
  initialQuantity: number;
  initialFoilQuantity: number;
  hasNonFoil: boolean;
  hasFoil: boolean;
  queryClient: any;
}

function CardQuantityControl({ cardId, initialQuantity, initialFoilQuantity, hasNonFoil, hasFoil, queryClient }: CardQuantityControlProps) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [foilQuantity, setFoilQuantity] = useState(initialFoilQuantity);

  // Update local state when initial values change
  useEffect(() => {
    setQuantity(initialQuantity);
    setFoilQuantity(initialFoilQuantity);
  }, [initialQuantity, initialFoilQuantity]);

  // Mutation for updating quantities
  const updateMutation = useMutation({
    mutationFn: async ({ newQuantity, newFoilQuantity }: { newQuantity: number; newFoilQuantity: number }) => {
      return collectionService.updateCardQuantity(cardId, newQuantity, newFoilQuantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cardCollection'] });
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });
      queryClient.invalidateQueries({ queryKey: ['chapterCards'] });
    },
  });

  // Debounced update effect (300ms to ensure updates are sent before modal closes)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (quantity !== initialQuantity || foilQuantity !== initialFoilQuantity) {
        updateMutation.mutate({ newQuantity: quantity, newFoilQuantity: foilQuantity });
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [quantity, foilQuantity]);

  return (
    <div className="flex gap-2">
      {/* Normal Quantity (only if card has non-foil version) */}
      {hasNonFoil && (
        <div className="flex items-center gap-1 bg-gray-700 rounded-lg px-2 py-1 border border-gray-600">
          <button
            onClick={() => setQuantity(Math.max(0, quantity - 1))}
            disabled={quantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{quantity}</span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-600 text-white font-bold"
          >
            +
          </button>
        </div>
      )}

      {/* Foil Quantity (only if card has foil version) */}
      {hasFoil && (
        <div className="flex items-center gap-1 rounded-lg px-2 py-1 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 hover:from-purple-500/40 hover:via-blue-500/40 hover:to-emerald-500/40 border border-yellow-500/30">
          <button
            onClick={() => setFoilQuantity(Math.max(0, foilQuantity - 1))}
            disabled={foilQuantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{foilQuantity}</span>
          <button
            onClick={() => setFoilQuantity(foilQuantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded text-white font-bold"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

// Wishlist quantity control component
interface WishlistQuantityControlProps {
  cardId: string;
  initialWishQuantity: number;
  initialWishFoilQuantity: number;
  hasNonFoil: boolean;
  hasFoil: boolean;
  queryClient: any;
}

function WishlistQuantityControl({ cardId, initialWishQuantity, initialWishFoilQuantity, hasNonFoil, hasFoil, queryClient }: WishlistQuantityControlProps) {
  const [wishQuantity, setWishQuantity] = useState(initialWishQuantity);
  const [wishFoilQuantity, setWishFoilQuantity] = useState(initialWishFoilQuantity);

  useEffect(() => {
    setWishQuantity(initialWishQuantity);
    setWishFoilQuantity(initialWishFoilQuantity);
  }, [initialWishQuantity, initialWishFoilQuantity]);

  const updateMutation = useMutation({
    mutationFn: async ({ newWishQuantity, newWishFoilQuantity }: { newWishQuantity: number; newWishFoilQuantity: number }) => {
      return collectionService.updateWishlistQuantity(cardId, newWishQuantity, newWishFoilQuantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      queryClient.invalidateQueries({ queryKey: ['cardCollection'] });
    },
  });

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (wishQuantity !== initialWishQuantity || wishFoilQuantity !== initialWishFoilQuantity) {
        updateMutation.mutate({ newWishQuantity: wishQuantity, newWishFoilQuantity: wishFoilQuantity });
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [wishQuantity, wishFoilQuantity]);

  return (
    <div className="flex gap-2">
      {hasNonFoil && (
        <div className="flex items-center gap-1 bg-pink-900/30 rounded-lg px-2 py-1 border border-pink-500/30">
          <button
            onClick={() => setWishQuantity(Math.max(0, wishQuantity - 1))}
            disabled={wishQuantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-pink-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{wishQuantity}</span>
          <button
            onClick={() => setWishQuantity(wishQuantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-pink-600/30 text-white font-bold"
          >
            +
          </button>
        </div>
      )}
      {hasFoil && (
        <div className="flex items-center gap-1 bg-pink-900/30 rounded-lg px-2 py-1 border border-yellow-500/30">
          <button
            onClick={() => setWishFoilQuantity(Math.max(0, wishFoilQuantity - 1))}
            disabled={wishFoilQuantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-pink-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-yellow-400 font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-yellow-400">{wishFoilQuantity}</span>
          <button
            onClick={() => setWishFoilQuantity(wishFoilQuantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-pink-600/30 text-yellow-400 font-bold"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

// Trade quantity control component
interface TradeQuantityControlProps {
  cardId: string;
  initialTradeQuantity: number;
  initialTradeFoilQuantity: number;
  hasNonFoil: boolean;
  hasFoil: boolean;
  queryClient: any;
}

function TradeQuantityControl({ cardId, initialTradeQuantity, initialTradeFoilQuantity, hasNonFoil, hasFoil, queryClient }: TradeQuantityControlProps) {
  const [tradeQuantity, setTradeQuantity] = useState(initialTradeQuantity);
  const [tradeFoilQuantity, setTradeFoilQuantity] = useState(initialTradeFoilQuantity);

  useEffect(() => {
    setTradeQuantity(initialTradeQuantity);
    setTradeFoilQuantity(initialTradeFoilQuantity);
  }, [initialTradeQuantity, initialTradeFoilQuantity]);

  const updateMutation = useMutation({
    mutationFn: async ({ newTradeQuantity, newTradeFoilQuantity }: { newTradeQuantity: number; newTradeFoilQuantity: number }) => {
      return collectionService.updateTradeQuantity(cardId, newTradeQuantity, newTradeFoilQuantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tradeList'] });
      queryClient.invalidateQueries({ queryKey: ['cardCollection'] });
    },
  });

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (tradeQuantity !== initialTradeQuantity || tradeFoilQuantity !== initialTradeFoilQuantity) {
        updateMutation.mutate({ newTradeQuantity: tradeQuantity, newTradeFoilQuantity: tradeFoilQuantity });
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [tradeQuantity, tradeFoilQuantity]);

  return (
    <div className="flex gap-2">
      {hasNonFoil && (
        <div className="flex items-center gap-1 bg-green-900/30 rounded-lg px-2 py-1 border border-green-500/30">
          <button
            onClick={() => setTradeQuantity(Math.max(0, tradeQuantity - 1))}
            disabled={tradeQuantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-green-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{tradeQuantity}</span>
          <button
            onClick={() => setTradeQuantity(tradeQuantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-green-600/30 text-white font-bold"
          >
            +
          </button>
        </div>
      )}
      {hasFoil && (
        <div className="flex items-center gap-1 bg-green-900/30 rounded-lg px-2 py-1 border border-yellow-500/30">
          <button
            onClick={() => setTradeFoilQuantity(Math.max(0, tradeFoilQuantity - 1))}
            disabled={tradeFoilQuantity === 0}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-green-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-yellow-400 font-bold"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-yellow-400">{tradeFoilQuantity}</span>
          <button
            onClick={() => setTradeFoilQuantity(tradeFoilQuantity + 1)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-green-600/30 text-yellow-400 font-bold"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

export function CardDetailsModal({ card, onClose, deckCards, onNavigate }: CardDetailsModalProps) {
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const [isCopying, setIsCopying] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [cardTransform, setCardTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);
  const [activeCollectionTab, setActiveCollectionTab] = useState<'collection' | 'wishlist' | 'trade'>('collection');
  const cardRef = useRef<HTMLDivElement>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);

  // Swipe handling for mobile
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  // Navigation logic
  const currentIndex = card && deckCards ? deckCards.findIndex(c => c.id === card.id) : -1;
  const isCardInDeck = currentIndex >= 0;
  const canNavigate = deckCards && deckCards.length > 1 && onNavigate && isCardInDeck;
  const hasPrevious = canNavigate && currentIndex > 0;
  const hasNext = canNavigate && currentIndex < deckCards.length - 1;

  const navigateToPrevious = useCallback(() => {
    if (hasPrevious && deckCards && onNavigate) {
      onNavigate(deckCards[currentIndex - 1]);
    }
  }, [hasPrevious, deckCards, currentIndex, onNavigate]);

  const navigateToNext = useCallback(() => {
    if (hasNext && deckCards && onNavigate) {
      onNavigate(deckCards[currentIndex + 1]);
    }
  }, [hasNext, deckCards, currentIndex, onNavigate]);

  // Keyboard navigation
  useEffect(() => {
    if (!canNavigate) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateToPrevious();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateToNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canNavigate, navigateToPrevious, navigateToNext]);

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current || !canNavigate) return;

    const distance = touchStartX.current - touchEndX.current;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && hasNext) {
      navigateToNext();
    } else if (isRightSwipe && hasPrevious) {
      navigateToPrevious();
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;

    const pxPercent = Math.round((x / rect.width) * 100);
    const pyPercent = Math.round((y / rect.height) * 100);

    setCardTransform({ rotateX, rotateY });
    setPointerPos({ x: pxPercent, y: pyPercent });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setCardTransform({ rotateX: 0, rotateY: 0 });
    setPointerPos({ x: 50, y: 50 });
  };

  // Fetch card data in current language
  const { data: cardInCurrentLanguage, isLoading: isLoadingCard } = useQuery({
    queryKey: ['card-detail', card?.id, language],
    queryFn: () => card ? cardService.getCardById(card.id, language) : Promise.resolve(null),
    enabled: !!card,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Use the card in current language (wait for full data to load)
  const displayCard = cardInCurrentLanguage;

  // Errata (text corrections) for this card in the current language
  const { data: errata } = useCardErrata(card?.id, language);

  // Primary translation is always the first one (in the requested language)
  // This is used for name and image display
  const primaryTranslation = displayCard?.translations?.[0] || null;

  // Get the best translation for abilities and keywords
  // Only use another translation if the primary one has NO text at all
  const getTranslationWithAbilities = () => {
    if (!displayCard?.translations) return null;

    // First, try the primary translation (translations[0])
    const hasAbilities = (primaryTranslation?.abilities?.length ?? 0) > 0;
    const hasKeywords = (primaryTranslation?.keywordAbilities?.length ?? 0) > 0;
    const hasText = !!primaryTranslation?.text;

    // If primary translation has abilities/keywords, or has text (which includes the content), use it
    // Don't mix abilities from another language with text from the primary language
    if (hasAbilities || hasKeywords || hasText) {
      return primaryTranslation;
    }

    // Only if primary translation has no abilities AND no text, try to find another one
    const translationWithData = displayCard.translations.find(
      t => (t.abilities?.length ?? 0) > 0 || (t.keywordAbilities?.length ?? 0) > 0
    );

    return translationWithData || primaryTranslation;
  };

  // activeTranslation is used for abilities (may differ from primaryTranslation only if primary has no text)
  const activeTranslation = getTranslationWithAbilities();

  // Fetch reprints for selected card - always use English as the base language to find all versions
  // Fetch reprints - search is done in English, but images are returned in the current language
  const { data: reprints } = useQuery({
    queryKey: ['card-reprints', card?.id, language],
    queryFn: () => card ? cardService.getCardReprints(card.id, language) : Promise.resolve([]),
    enabled: !!card,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch collection info for all reprints (if authenticated)
  const reprintQueries = useQueries({
    queries: (reprints || []).map((reprint) => ({
      queryKey: ['cardCollection', reprint.id],
      queryFn: () => collectionService.getCardWithCollectionInfo(reprint.id),
      enabled: isAuthenticated && !!reprints && reprints.length > 0,
      staleTime: 5 * 60 * 1000,
    })),
  });

  // Copy image to clipboard
  const handleCopyImage = async () => {
    if (!primaryTranslation?.imageUrl) return;

    setIsCopying(true);
    setCopySuccess(false);

    try {
      // Check if clipboard API is available
      if (!navigator.clipboard || !window.ClipboardItem) {
        throw new Error('Clipboard API not available');
      }

      const imageUrl = primaryTranslation.imageUrl;

      // Use backend proxy to bypass CORS issues (same as PDF generation)
      const proxyUrl = getProxiedImageUrl(imageUrl, true);

      // Fetch image through backend proxy
      const response = await fetch(proxyUrl);

      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();

      // Convert to PNG for better compatibility
      const img = new Image();
      const objectUrl = URL.createObjectURL(blob);

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = objectUrl;
      });

      // Create canvas and convert to PNG
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Failed to get canvas context');
      }

      ctx.drawImage(img, 0, 0);

      // Clean up object URL
      URL.revokeObjectURL(objectUrl);

      // Convert canvas to blob
      const finalBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to convert canvas to blob'));
          }
        }, 'image/png');
      });

      // Copy to clipboard
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': finalBlob
        })
      ]);

      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy image:', error);
      // Show error feedback
      alert(t.cardDetails.copyImageError || 'Failed to copy image to clipboard');
    } finally {
      setIsCopying(false);
    }
  };

  if (!card) return null;

  // Show loading state while fetching full card data
  if (isLoadingCard || !displayCard) {
    return (
      <div
        className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fade-in"
        onClick={onClose}
      >
        <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-8 shadow-2xl border border-amber-500/30">
          <div className="flex items-center gap-3 text-white">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            <span>{t.cardList.loading}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-0 md:p-4 z-[60] animate-fade-in"
      onClick={onClose}
    >
      {/* Navigation arrows - Desktop only */}
      {canNavigate && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigateToPrevious();
            }}
            disabled={!hasPrevious}
            className={`hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-[70] w-12 h-12 items-center justify-center rounded-full bg-gray-800/80 border border-gray-600 transition-all ${
              hasPrevious
                ? 'hover:bg-purple-600/50 hover:border-purple-500 text-white cursor-pointer'
                : 'opacity-30 cursor-not-allowed text-gray-500'
            }`}
          >
            <ChevronLeft size={28} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigateToNext();
            }}
            disabled={!hasNext}
            className={`hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-[70] w-12 h-12 items-center justify-center rounded-full bg-gray-800/80 border border-gray-600 transition-all ${
              hasNext
                ? 'hover:bg-purple-600/50 hover:border-purple-500 text-white cursor-pointer'
                : 'opacity-30 cursor-not-allowed text-gray-500'
            }`}
          >
            <ChevronRight size={28} />
          </button>
        </>
      )}

      <div
        ref={modalContentRef}
        className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-none md:rounded-2xl p-4 md:p-6 w-full h-full md:h-auto md:max-w-5xl md:max-h-[90vh] overflow-y-auto shadow-2xl border-0 md:border border-amber-500/30 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <Link
              to={`/cards/${card.id}`}
              className="group flex items-center gap-2 hover:opacity-80 transition-opacity"
              title={t.cardDetails.viewFullPage}
            >
              <h2 className="text-xl sm:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                {primaryTranslation?.fullName}
              </h2>
              <ExternalLink size={18} className="text-amber-400/60 group-hover:text-amber-400 transition-colors flex-shrink-0" />
            </Link>
            {/* Card position indicator */}
            {canNavigate && currentIndex >= 0 && (
              <span className="px-2 py-1 bg-gray-700/50 rounded-lg text-sm text-gray-400 font-mono">
                {currentIndex + 1}/{deckCards.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-amber-400 text-3xl transition-colors hover:rotate-90 transform duration-200 w-10 h-10 hidden md:flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Mobile swipe hint */}
        {canNavigate && (
          <div className="md:hidden flex items-center justify-center gap-2 mb-3 text-xs text-gray-500">
            <ChevronLeft size={14} />
            <span>{t.cardDetails.swipeToNavigate || 'Swipe to navigate'}</span>
            <ChevronRight size={14} />
          </div>
        )}

        <div className="grid md:grid-cols-5 gap-4 md:gap-6">
          {/* Image */}
          <div className="md:col-span-2 space-y-4">
            {/* Desktop: 3D hover effect */}
            <div
              ref={cardRef}
              className="relative hidden md:block"
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              style={{ perspective: '1000px' }}
            >
              <div
                className="transition-transform duration-200 ease-out"
                style={{
                  transform: `rotateX(${cardTransform.rotateX}deg) rotateY(${cardTransform.rotateY}deg)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                <img
                  src={primaryTranslation?.imageUrl}
                  alt={primaryTranslation?.fullName}
                  className="w-full rounded-lg transition-shadow duration-300"
                  style={{
                    boxShadow: isHovering
                      ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                      : '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                />
                {/* Foil shine — holographic rainbow layer */}
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none"
                  style={{
                    backgroundImage: `repeating-linear-gradient(
                      ${pointerPos.x * 3 - 100}deg,
                      hsla(0, 100%, 60%, 0.5) 0%,
                      hsla(40, 100%, 60%, 0.5) 8%,
                      hsla(60, 100%, 60%, 0.5) 16%,
                      hsla(120, 100%, 60%, 0.5) 28%,
                      hsla(180, 100%, 60%, 0.5) 40%,
                      hsla(220, 100%, 60%, 0.5) 52%,
                      hsla(270, 100%, 60%, 0.5) 64%,
                      hsla(320, 100%, 60%, 0.5) 78%,
                      hsla(360, 100%, 60%, 0.5) 90%,
                      hsla(0, 100%, 60%, 0.5) 100%
                    )`,
                    backgroundSize: '200% 200%',
                    backgroundPosition: `${pointerPos.x}% ${pointerPos.y}%`,
                    mixBlendMode: 'color-dodge',
                    filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
                    opacity: isHovering ? 0.6 : 0,
                    transition: 'opacity 0.4s ease',
                  }}
                />
                {/* Foil glare — radial light that follows cursor */}
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none"
                  style={{
                    backgroundImage: `radial-gradient(
                      farthest-corner circle at ${pointerPos.x}% ${pointerPos.y}%,
                      rgba(255, 255, 255, 0.65) 10%,
                      rgba(255, 255, 255, 0.2) 30%,
                      rgba(0, 0, 0, 0.4) 70%
                    )`,
                    mixBlendMode: 'overlay',
                    opacity: isHovering ? 0.5 : 0,
                    transition: 'opacity 0.4s ease',
                  }}
                />
                {/* Idle foil animation when not hovering */}
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none overflow-hidden"
                  style={{
                    opacity: isHovering ? 0 : 1,
                    transition: 'opacity 0.4s ease',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '-100%',
                      width: '300%',
                      height: '100%',
                      backgroundImage: `linear-gradient(
                        105deg,
                        transparent 0%,
                        transparent 30%,
                        hsla(0, 100%, 60%, 0.5) 33%,
                        hsla(60, 100%, 60%, 0.5) 37%,
                        hsla(120, 100%, 60%, 0.5) 41%,
                        hsla(180, 100%, 60%, 0.5) 45%,
                        hsla(270, 100%, 60%, 0.5) 49%,
                        hsla(320, 100%, 60%, 0.5) 53%,
                        hsla(360, 100%, 60%, 0.5) 57%,
                        transparent 60%,
                        transparent 100%
                      )`,
                      mixBlendMode: 'color-dodge',
                      filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
                      opacity: 0.4,
                      animation: 'idle-foil-modal 6s ease-in-out infinite',
                    }}
                  />
                  <style>{`
                    @keyframes idle-foil-modal {
                      0%, 55% {
                        transform: translateX(100%);
                      }
                      85%, 100% {
                        transform: translateX(-33%);
                      }
                    }
                  `}</style>
                </div>
              </div>
            </div>

            {/* Mobile: Image display with idle foil animation */}
            <div className="relative md:hidden">
              <img
                src={primaryTranslation?.imageUrl}
                alt={primaryTranslation?.fullName}
                className="w-full rounded-lg"
              />
              {/* Idle foil animation */}
              <div
                className="absolute inset-0 rounded-lg pointer-events-none overflow-hidden"
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '300%',
                    height: '100%',
                    backgroundImage: `linear-gradient(
                      105deg,
                      transparent 0%,
                      transparent 30%,
                      hsla(0, 100%, 60%, 0.5) 33%,
                      hsla(60, 100%, 60%, 0.5) 37%,
                      hsla(120, 100%, 60%, 0.5) 41%,
                      hsla(180, 100%, 60%, 0.5) 45%,
                      hsla(270, 100%, 60%, 0.5) 49%,
                      hsla(320, 100%, 60%, 0.5) 53%,
                      hsla(360, 100%, 60%, 0.5) 57%,
                      transparent 60%,
                      transparent 100%
                    )`,
                    mixBlendMode: 'color-dodge',
                    filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
                    opacity: 0.4,
                    animation: 'idle-foil-modal 6s ease-in-out infinite',
                  }}
                />
              </div>
            </div>

            {/* Copy Image Button */}
            <button
              onClick={handleCopyImage}
              disabled={isCopying}
              className={`w-full py-2 px-4 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                copySuccess
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700'
              } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isCopying ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t.cardDetails.copying}
                </>
              ) : copySuccess ? (
                <>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t.cardDetails.copiedImage}
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  {t.cardDetails.copyImage}
                </>
              )}
            </button>

            {/* CardMarket Prices */}
            {displayCard.cardMarketPrices && displayCard.cardMarketPrices.length > 0 && (() => {
              // Utiliser les prix dans la langue actuelle de l'utilisateur
              const currentLanguagePrices = displayCard.cardMarketPrices.find(
                (price) => price.language === language
              );

              if (!currentLanguagePrices) return null;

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
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 text-sm">
                    {currentLanguagePrices.avg !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceAvg}</div>
                        <div className="text-amber-400 font-bold">{formatPrice(currentLanguagePrices.avg)}</div>
                      </div>
                    )}
                    {displayCard.hasNonFoil && currentLanguagePrices.trend !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceTrend}</div>
                        <div className="text-blue-400 font-bold">{formatPrice(currentLanguagePrices.trend)}</div>
                      </div>
                    )}
                    {displayCard.hasNonFoil && currentLanguagePrices.low !== null && (
                      <div className="bg-gray-700/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">{t.cardDetails.priceLow}</div>
                        <div className="text-green-400 font-bold">{formatPrice(currentLanguagePrices.low)}</div>
                      </div>
                    )}
                    {displayCard.hasNonFoil && currentLanguagePrices.lowExPlus !== null && (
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
                    {displayCard.cardMarketUrl && (
                      <a
                        href={getCardMarketUrlWithLanguage(displayCard.cardMarketUrl, language)}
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
          <div className="md:col-span-3 space-y-4 text-white">
            {/* Type, Cost, Colors, Rarity, Stats — all inline */}
            <div className="flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${
                {
                  CHARACTER: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
                  ACTION: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
                  ITEM: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
                  LOCATION: 'bg-green-500/20 text-green-400 border-green-500/30',
                }[displayCard.type] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
              }`}>
                {t.cardType[displayCard.type]}
              </span>
              <InkCost cost={displayCard.cost} size="md" inkwell={displayCard.inkwell} />
              {displayCard.colors.length > 0 && (
                <ColorIcons colors={displayCard.colors} size="md" />
              )}
              <RarityIcon rarity={displayCard.rarity} size="md" />
              {displayCard.strength !== null && (
                <div className="relative w-8 h-8 flex-shrink-0">
                  <img src={strengthIcon} alt={t.cardDetails.strength} className="w-full h-full" />
                  <span className="absolute inset-0 flex items-center justify-center text-black font-bold text-sm">
                    {displayCard.strength}
                  </span>
                </div>
              )}
              {displayCard.willpower !== null && (
                <div className="relative w-8 h-8 flex-shrink-0">
                  <img src={willpowerIcon} alt={t.cardDetails.willpower} className="w-full h-full" />
                  <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-sm drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
                    {displayCard.willpower}
                  </span>
                </div>
              )}
              {displayCard.lore !== null && (
                <div className="relative w-7 h-10 flex-shrink-0">
                  <img src={loreIcon} alt={t.cardDetails.lore} className="w-full h-full object-contain opacity-40" />
                  <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-sm pt-1 drop-shadow-[0_0_3px_rgba(0,0,0,0.8)]">
                    {displayCard.lore}
                  </span>
                </div>
              )}
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${
                displayCard.coreAllowed
                  ? 'bg-green-500/20 text-green-400 border-green-500/30'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
              }`}>
                {displayCard.coreAllowed ? t.cardDetails.coreFormat : t.cardDetails.infinityOnly}
              </span>
              {errata && errata.length > 0 && (
                <span className="px-3 py-1 rounded-full text-sm font-medium border bg-red-500/20 text-red-400 border-red-500/30">
                  {t.errata.badge}
                </span>
              )}
            </div>

            {((activeTranslation?.abilities && activeTranslation.abilities.length > 0) || primaryTranslation?.text) && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.text}</h3>
                <div className="space-y-2">
                  {activeTranslation?.abilities && activeTranslation.abilities.length > 0 ? (() => {
                    // Check if text contains more than just the abilities (e.g., for songs)
                    let remainingText = primaryTranslation?.text || '';
                    activeTranslation.abilities.forEach(ability => {
                      remainingText = remainingText.replace(ability, '').trim();
                    });

                    return (
                      <>
                        {activeTranslation.abilities.map((ability, index) => {
                    // Patterns pour détecter les noms de capacités :
                    // 1. Mots en majuscules + chiffre optionnel + symboles optionnels + parenthèses : "Mélomane 5 (...)" ou "Boost 1 ⬡ (...)"
                    // 2. Mots en majuscules + symboles optionnels + tiret : "A WONDERFUL DREAM ⟳ — ..."
                    // 3. Mots en majuscules suivis du texte : "VOICELESS This..." ou "DÉBUTS MUSICAUX Lorsque..."

                    const keywordAbilities = activeTranslation?.keywordAbilities || [];

                    // Fonction pour mettre en gras les keyword abilities dans le texte
                    const highlightKeywords = (text: string) => {
                      if (!keywordAbilities.length) return text;

                      let parts: (string | JSX.Element)[] = [text];

                      // Unicode-friendly word boundary pattern (works with accented characters like Agilité)
                      const wordStart = '(?<![a-zA-ZÀ-ÖØ-öø-ÿŒœ])';
                      const wordEnd = '(?![a-zA-ZÀ-ÖØ-öø-ÿŒœ])';

                      keywordAbilities.forEach((keyword) => {
                        const newParts: (string | JSX.Element)[] = [];
                        parts.forEach((part) => {
                          if (typeof part === 'string') {
                            // Créer une regex qui cherche le keyword avec ses variantes (avec ou sans chiffre)
                            const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            const regex = new RegExp(`${wordStart}(${escapedKeyword}(?:\\s+\\d+)?)${wordEnd}`, 'gi');
                            const segments = part.split(regex);

                            segments.forEach((segment, i) => {
                              if (i % 2 === 1) {
                                // C'est un match du keyword
                                newParts.push(<strong key={`${index}-${keyword}-${i}`} className="font-bold text-amber-300">{segment}</strong>);
                              } else if (segment) {
                                newParts.push(segment);
                              }
                            });
                          } else {
                            newParts.push(part);
                          }
                        });
                        parts = newParts;
                      });

                      return parts;
                    };

                    const matchWithParens = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*(?:\s+\d+)?(?:\s+[⟳◊¤⬡]+)?)\s+(\(.+?\))(.*)$/s);
                    // Match abilities with cost/symbols and optional text before dash:
                    // "LUEUR DE PUISSANCE 1 ⬡, bannissez cet objet — Placez..."
                    // "L'APPEL DU CHAUDRON ⟳, 1 ⬡ — Placez..."
                    const matchWithCostAndDash = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*)\s+((?:[⟳◊¤⬡]+\s*[,;]?\s*)?(?:\d+\s*[⟳◊¤⬡]+)?(?:\s*[,;]\s*.+?)?)?\s*[-–—]\s*(.+)$/s);
                    const matchWithSymbol = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*)\s*([⟳◊¤⬡]+)?\s*[-–—]\s*(.+)$/s);
                    // Match simple abilities with optional punctuation:
                    // "OH, JE SURVIVRAI Tant qu'il y a..."
                    // "DÉBUTS MUSICAUX Lorsque..."
                    // "ET DEUX FOIS RIEN ! Lorsque..."
                    // "MERCI DE T'INTÉRESSER À MOI Jouer..." (with curly apostrophe \u2019)
                    const matchSimple = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*?)\s*([!?.:;…]?)\s+([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ](?:[a-zàâäéèêëïîôöùûüÿçœ]|\s+[a-zàâäéèêëïîôöùûüÿçœ]).+)$/s);

                    if (matchWithParens) {
                      // Ex: "Mélomane 5 (Ce personnage...)" ou "Boost 1 ⬡ (Une fois...)"
                      return (
                        <div key={index} className="text-sm">
                          <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                            {matchWithParens[1].trim()}
                          </span>
                          <span className="ml-2 text-gray-400 italic">{highlightKeywords(matchWithParens[2])}</span>
                          {matchWithParens[3] && matchWithParens[3].trim() && <div className="mt-1">{highlightKeywords(matchWithParens[3].trim())}</div>}
                        </div>
                      );
                    } else if (matchWithCostAndDash) {
                      // Ex: "LUEUR DE PUISSANCE 1 ⬡, bannissez cet objet — Placez..."
                      return (
                        <div key={index} className="text-sm">
                          <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                            {matchWithCostAndDash[1].trim()}
                          </span>
                          {matchWithCostAndDash[2] && (
                            <span className="ml-2 text-gray-400">{matchWithCostAndDash[2]}</span>
                          )}
                          <span className="ml-2">{highlightKeywords(matchWithCostAndDash[3])}</span>
                        </div>
                      );
                    } else if (matchWithSymbol) {
                      // Ex: "A WONDERFUL DREAM ⟳ — Remove up to 3..."
                      return (
                        <div key={index} className="text-sm">
                          <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                            {matchWithSymbol[1].trim()} {matchWithSymbol[2] || ''}
                          </span>
                          <span className="ml-2">{highlightKeywords(matchWithSymbol[3])}</span>
                        </div>
                      );
                    } else if (matchSimple) {
                      // Ex: "DÉBUTS MUSICAUX Lorsque..." ou "ET DEUX FOIS RIEN ! Lorsque..."
                      return (
                        <div key={index} className="text-sm">
                          <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                            {matchSimple[1].trim()}{matchSimple[2]}
                          </span>
                          <span className="ml-2">{highlightKeywords(matchSimple[3])}</span>
                        </div>
                      );
                    }

                    return <p key={index} className="text-sm">{highlightKeywords(ability)}</p>;
                  })}
                        {/* Display remaining text that's not in abilities (e.g., song effects) */}
                        {remainingText && (
                          <p className="text-sm">{remainingText}</p>
                        )}
                      </>
                    );
                  })() : (
                    // Fallback: display simple text if no abilities array
                    primaryTranslation?.text && (
                      <p className="text-sm">{primaryTranslation.text}</p>
                    )
                  )}
                </div>

                {/* Flavor Text - displayed below abilities with separator */}
                {primaryTranslation?.flavorText && (
                  <>
                    <div className="mt-3 pt-3">
                      <div className="w-[70%] mb-3 h-px bg-gradient-to-r from-gray-600 to-transparent"></div>
                      <p className="text-sm italic text-gray-400">
                        {primaryTranslation.flavorText}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {errata && errata.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.errata.sectionTitle}</h3>
                <div className="space-y-2">
                  {errata.map((e) => (
                    <ErrataEntry key={e.id} errata={e} />
                  ))}
                </div>
              </div>
            )}

            {activeTranslation?.keywordAbilities && activeTranslation.keywordAbilities.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.keywords}</h3>
                <div className="flex flex-wrap gap-2">
                  {activeTranslation.keywordAbilities.map((keyword, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg text-sm font-semibold text-white shadow-md"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Alter Targets Section */}
            {activeTranslation?.keywordAbilities && activeTranslation.keywordAbilities.length > 0 && (
              <AlterTargets
                cardId={card.id}
                keywordAbilities={activeTranslation.keywordAbilities}
              />
            )}

            {/* Collection, Wishlist, Trade Section - Tabs */}
            <div className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
              {isAuthenticated ? (
                <>
                  {/* Tab Headers */}
                  <div className="flex border-b border-gray-700">
                    <button
                      onClick={() => setActiveCollectionTab('collection')}
                      className={`flex-1 flex items-center justify-center gap-2 px-1.5 sm:px-3 py-2 text-xs font-semibold uppercase tracking-normal sm:tracking-wide transition-colors ${
                        activeCollectionTab === 'collection'
                          ? 'bg-purple-500/20 text-purple-400 border-b-2 border-purple-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      {t.collection?.tabCollectionShort || 'Collection'}
                    </button>
                    <button
                      onClick={() => setActiveCollectionTab('wishlist')}
                      className={`flex-1 flex items-center justify-center gap-2 px-1.5 sm:px-3 py-2 text-xs font-semibold uppercase tracking-normal sm:tracking-wide transition-colors ${
                        activeCollectionTab === 'wishlist'
                          ? 'bg-pink-500/20 text-pink-400 border-b-2 border-pink-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                      {t.collection?.tabWishlistShort || 'Wishes'}
                    </button>
                    <button
                      onClick={() => setActiveCollectionTab('trade')}
                      className={`flex-1 flex items-center justify-center gap-2 px-1.5 sm:px-3 py-2 text-xs font-semibold uppercase tracking-normal sm:tracking-wide transition-colors ${
                        activeCollectionTab === 'trade'
                          ? 'bg-green-500/20 text-green-400 border-b-2 border-green-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      {t.collection?.tabTradeShort || 'Trade'}
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="p-3">
                    {/* Collection Tab Content */}
                    {activeCollectionTab === 'collection' && (
                      <div className="space-y-2">
                        {reprints && reprints.length > 0 ? (
                          reprints.map((reprint, index) => {
                            const query = reprintQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === displayCard.setCode &&
                                                 reprint.number === displayCard.number &&
                                                 (reprint.variant || '') === (displayCard.variant || '');

                            return (
                              <div key={index} className={`flex flex-wrap items-center justify-between gap-1 rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-purple-500/20 border border-purple-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                <span className="text-sm font-mono flex items-center gap-2">
                                  {formatSetReference(reprint.setCode)}{' '}
                                  <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                </span>
                                <CardQuantityControl
                                  cardId={reprint.id}
                                  initialQuantity={collectionInfo?.quantity || 0}
                                  initialFoilQuantity={collectionInfo?.foilQuantity || 0}
                                  hasNonFoil={reprint.hasNonFoil}
                                  hasFoil={reprint.hasFoil}
                                  queryClient={queryClient}
                                />
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex items-center justify-between bg-gray-700/50 rounded-lg p-2">
                            <span className="text-sm font-mono">
                              {formatSetReference(displayCard.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(displayCard.number, displayCard.variant)}</span>
                            </span>
                            <CardQuantityControl
                              cardId={displayCard.id}
                              initialQuantity={0}
                              initialFoilQuantity={0}
                              hasNonFoil={displayCard.hasNonFoil}
                              hasFoil={displayCard.hasFoil}
                              queryClient={queryClient}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Wishlist Tab Content */}
                    {activeCollectionTab === 'wishlist' && (
                      <div className="space-y-2">
                        {reprints && reprints.length > 0 ? (
                          reprints.map((reprint, index) => {
                            const query = reprintQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === displayCard.setCode &&
                                                 reprint.number === displayCard.number &&
                                                 (reprint.variant || '') === (displayCard.variant || '');

                            return (
                              <div key={`wishlist-${index}`} className={`flex flex-wrap items-center justify-between gap-1 rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-pink-500/20 border border-pink-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                <span className="text-sm font-mono flex items-center gap-2">
                                  {formatSetReference(reprint.setCode)}{' '}
                                  <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                </span>
                                <WishlistQuantityControl
                                  cardId={reprint.id}
                                  initialWishQuantity={collectionInfo?.wishQuantity || 0}
                                  initialWishFoilQuantity={collectionInfo?.wishFoilQuantity || 0}
                                  hasNonFoil={reprint.hasNonFoil}
                                  hasFoil={reprint.hasFoil}
                                  queryClient={queryClient}
                                />
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex items-center justify-between bg-gray-700/50 rounded-lg p-2">
                            <span className="text-sm font-mono">
                              {formatSetReference(displayCard.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(displayCard.number, displayCard.variant)}</span>
                            </span>
                            <WishlistQuantityControl
                              cardId={displayCard.id}
                              initialWishQuantity={0}
                              initialWishFoilQuantity={0}
                              hasNonFoil={displayCard.hasNonFoil}
                              hasFoil={displayCard.hasFoil}
                              queryClient={queryClient}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Trade Tab Content */}
                    {activeCollectionTab === 'trade' && (
                      <div className="space-y-2">
                        {reprints && reprints.length > 0 ? (
                          reprints.map((reprint, index) => {
                            const query = reprintQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === displayCard.setCode &&
                                                 reprint.number === displayCard.number &&
                                                 (reprint.variant || '') === (displayCard.variant || '');

                            return (
                              <div key={`trade-${index}`} className={`flex flex-wrap items-center justify-between gap-1 rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-green-500/20 border border-green-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                <span className="text-sm font-mono flex items-center gap-2">
                                  {formatSetReference(reprint.setCode)}{' '}
                                  <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                </span>
                                <TradeQuantityControl
                                  cardId={reprint.id}
                                  initialTradeQuantity={collectionInfo?.tradeQuantity || 0}
                                  initialTradeFoilQuantity={collectionInfo?.tradeFoilQuantity || 0}
                                  hasNonFoil={reprint.hasNonFoil}
                                  hasFoil={reprint.hasFoil}
                                  queryClient={queryClient}
                                />
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex items-center justify-between bg-gray-700/50 rounded-lg p-2">
                            <span className="text-sm font-mono">
                              {formatSetReference(displayCard.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(displayCard.number, displayCard.variant)}</span>
                            </span>
                            <TradeQuantityControl
                              cardId={displayCard.id}
                              initialTradeQuantity={0}
                              initialTradeFoilQuantity={0}
                              hasNonFoil={displayCard.hasNonFoil}
                              hasFoil={displayCard.hasFoil}
                              queryClient={queryClient}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-3">
                  <div className="flex items-center gap-2 text-purple-400 mb-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <span className="text-sm font-semibold uppercase tracking-wide">Collection</span>
                  </div>
                  <p className="text-sm text-gray-400 italic">
                    {t.cardDetails.signInToManageCollection || 'Sign in to manage your collection'}
                  </p>
                </div>
              )}
            </div>

            <CardDecksSection cardId={card.id} />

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
                    {formatSetReference(displayCard.setCode)}{' '}
                    <span className="text-gray-400">#{formatCardNumber(displayCard.number, displayCard.variant)}</span>
                  </span>
                )}
              </div>
            </div>

            {primaryTranslation?.cardIdentifier && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.cardIdentifier || 'Card Identifier'}</h3>
                <p className="font-mono text-sm">{primaryTranslation.cardIdentifier}</p>
              </div>
            )}

            {primaryTranslation?.subtypes && primaryTranslation.subtypes.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.subtypes}</h3>
                <p>{primaryTranslation.subtypes.join(', ')}</p>
              </div>
            )}

            {primaryTranslation?.story && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.story}</h3>
                <p>{primaryTranslation.story}</p>
              </div>
            )}

            {displayCard.artists.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.artists}</h3>
                <p>{displayCard.artists.join(', ')}</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Mobile floating close button */}
      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[70]">
        <button
          onClick={onClose}
          className="px-8 py-3 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-full text-white font-semibold shadow-lg transition-colors"
        >
          {t.common?.close || 'Close'}
        </button>
      </div>
    </div>
  );
}

import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Copy, Check, Loader2, Globe, Pencil, Plus, X, Save } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { cardService } from '../services/cardService';
import { collectionService } from '../services/collectionService';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { ColorIcons } from '../components/cards/ColorIcon';
import { RarityIcon } from '../components/cards/RarityIcon';
import { InkCost } from '../components/cards/InkCost';
import { AlterTargets } from '../components/cards/AlterTargets';
import { CardDecksSection } from '../components/cards/CardDecksSection';
import { ErrataEntry } from '../components/cards/ErrataEntry';
import { useCardErrata } from '../hooks/useCardErrata';
import { getProxiedImageUrl } from '../utils/imageProxy';
import { formatSetReference } from '../utils/sets';

const CARD_LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
type CardLanguage = typeof CARD_LANGUAGES[number];

const LANGUAGE_NAMES: Record<CardLanguage, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
};

const LANGUAGE_FLAGS: Record<CardLanguage, string> = {
  en: '🇬🇧',
  fr: '🇫🇷',
  de: '🇩🇪',
  it: '🇮🇹',
};

const CARDMARKET_LANGUAGE_CODES: Record<CardLanguage, number> = {
  en: 1,
  fr: 2,
  de: 3,
  it: 5,
};

function getCardMarketUrlWithLanguage(url: string, language: CardLanguage): string {
  const langCode = CARDMARKET_LANGUAGE_CODES[language];
  // Replace /en/ path with the appropriate language for fr, de, it
  const urlPath = ['fr', 'de', 'it'].includes(language)
    ? url.replace('/en/', `/${language}/`)
    : url;
  const urlObj = new URL(urlPath);
  urlObj.searchParams.set('language', langCode.toString());
  return urlObj.toString();
}

function formatCardNumber(number: number, variant: string | null): string {
  if (!variant) {
    return `${number}`;
  } else if (variant.length === 1) {
    return `${number}${variant}`;
  } else {
    return `${number}/${variant.toUpperCase()}`;
  }
}

// Quantity control component for a single card
interface CardQuantityControlProps {
  cardId: string;
  initialQuantity: number;
  initialFoilQuantity: number;
  hasNonFoil: boolean;
  hasFoil: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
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

  // Debounced update effect (300ms to ensure updates are sent before page navigation)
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
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{quantity}</span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-600 text-white font-bold text-lg"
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
            className="w-8 h-8 flex items-center justify-center rounded disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{foilQuantity}</span>
          <button
            onClick={() => setFoilQuantity(foilQuantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded text-white font-bold text-lg"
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
  queryClient: ReturnType<typeof useQueryClient>;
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
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-pink-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{wishQuantity}</span>
          <button
            onClick={() => setWishQuantity(wishQuantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-pink-600/30 text-white font-bold text-lg"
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
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-pink-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-yellow-400 font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-yellow-400">{wishFoilQuantity}</span>
          <button
            onClick={() => setWishFoilQuantity(wishFoilQuantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-pink-600/30 text-yellow-400 font-bold text-lg"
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
  queryClient: ReturnType<typeof useQueryClient>;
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
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-green-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-white">{tradeQuantity}</span>
          <button
            onClick={() => setTradeQuantity(tradeQuantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-green-600/30 text-white font-bold text-lg"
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
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-green-600/30 disabled:opacity-50 disabled:cursor-not-allowed text-yellow-400 font-bold text-lg"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold text-yellow-400">{tradeFoilQuantity}</span>
          <button
            onClick={() => setTradeFoilQuantity(tradeFoilQuantity + 1)}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-green-600/30 text-yellow-400 font-bold text-lg"
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}


export function CardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [copyingImage, setCopyingImage] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [selectedCardLanguage, setSelectedCardLanguage] = useState<CardLanguage>(
    CARD_LANGUAGES.includes(language as CardLanguage) ? language as CardLanguage : 'en'
  );
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [cardTransform, setCardTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const [isLongPressing, setIsLongPressing] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const previousImageUrl = useRef<string | null>(null);
  const [activeCollectionTab, setActiveCollectionTab] = useState<'collection' | 'wishlist' | 'trade'>('collection');
  const [isEditingCardMarketUrl, setIsEditingCardMarketUrl] = useState(false);
  const [cardMarketUrlInput, setCardMarketUrlInput] = useState('');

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

  // Fullscreen modal interactive state
  const [fsTransform, setFsTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [fsPointer, setFsPointer] = useState({ x: 50, y: 50 });
  const [fsHovering, setFsHovering] = useState(false);
  const fsCardRef = useRef<HTMLDivElement>(null);

  const handleFsMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!fsCardRef.current) return;
    const rect = fsCardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;
    setFsTransform({ rotateX, rotateY });
    setFsPointer({ x: Math.round((x / rect.width) * 100), y: Math.round((y / rect.height) * 100) });
  };

  const handleFsMouseLeave = () => {
    setFsHovering(false);
    setFsTransform({ rotateX: 0, rotateY: 0 });
    setFsPointer({ x: 50, y: 50 });
  };

  // Long press handlers for copying image
  const handleLongPressStart = () => {
    longPressTimer.current = setTimeout(() => {
      setIsLongPressing(true);
      handleCopyImage();
    }, 500); // 500ms for long press
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    setIsLongPressing(false);
  };

  const handleImageClick = () => {
    // Only open fullscreen if it wasn't a long press
    if (!isLongPressing && !copyingImage && !copiedImage) {
      setShowFullscreen(true);
    }
  };

  // Reset selected language when app language changes
  useEffect(() => {
    setSelectedCardLanguage(CARD_LANGUAGES.includes(language as CardLanguage) ? language as CardLanguage : 'en');
  }, [language]);


  // Fetch card with all translations (no language parameter)
  const { data: cardData, isLoading, error } = useQuery({
    queryKey: ['card-detail-full', id],
    queryFn: () => id ? cardService.getCardById(id) : Promise.resolve(null),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  // Get available languages from backend response
  const availableLanguages = (cardData?.availableLanguages || []) as CardLanguage[];

  // Create a card object with the selected translation
  const card = cardData ? {
    ...cardData,
    translations: cardData.translations
      ?.filter((t: { language: string }) => t.language === selectedCardLanguage || t.language === 'en')
      .sort((a: { language: string }, b: { language: string }) => {
        if (a.language === selectedCardLanguage) return -1;
        if (b.language === selectedCardLanguage) return 1;
        return 0;
      }),
  } : null;

  // Errata (text corrections) for this card in the currently selected card language
  const { data: errata } = useCardErrata(card?.id, selectedCardLanguage);

  // Get current image URL for tracking changes
  const currentImageUrl = card?.translations?.[0]?.imageUrl;

  // Reset image loaded state when image URL changes
  useEffect(() => {
    if (currentImageUrl && currentImageUrl !== previousImageUrl.current) {
      setImageLoaded(false);
      previousImageUrl.current = currentImageUrl;
    }
  }, [currentImageUrl]);

  // Fetch reprints with full data (id, imageUrl, etc.)
  // Search is done in English to find all versions, but images are returned in the selected language
  const { data: reprints } = useQuery({
    queryKey: ['card-reprints', id, selectedCardLanguage],
    queryFn: () => id ? cardService.getCardReprints(id, selectedCardLanguage) : Promise.resolve([]),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch card popularity
  const { data: popularity } = useQuery({
    queryKey: ['card-popularity', id],
    queryFn: () => id ? cardService.getCardPopularity(id) : Promise.resolve({ deckCount: 0, totalDecks: 0, percentage: 0, format: 'CORE' as const }),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch collection info for all reprints (if authenticated)
  const reprintCollectionQueries = useQueries({
    queries: (reprints || []).map((reprint) => ({
      queryKey: ['cardCollection', reprint.id],
      queryFn: () => collectionService.getCardWithCollectionInfo(reprint.id),
      enabled: isAuthenticated && !!reprints && reprints.length > 0,
      staleTime: 5 * 60 * 1000,
    })),
  });

  // Mutation for updating CardMarket URL
  const updateCardMarketUrlMutation = useMutation({
    mutationFn: ({ cardId, url }: { cardId: string; url: string | null }) =>
      cardService.updateCardMarketUrl(cardId, url),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['card-detail-full', id] });
      setIsEditingCardMarketUrl(false);
      setCardMarketUrlInput('');
    },
  });

  const handleCopyImage = async () => {
    if (!card || !translation) return;

    setCopyingImage(true);
    try {
      // Check if clipboard API is available
      if (!navigator.clipboard || !window.ClipboardItem) {
        throw new Error('Clipboard API not available');
      }

      const proxyUrl = getProxiedImageUrl(translation.imageUrl, true);

      // Fetch image through backend proxy to avoid CORS issues
      const response = await fetch(proxyUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();

      // Convert to PNG for better compatibility
      const img = new Image();
      const objectUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = objectUrl;
      });

      // Draw image to canvas and convert to PNG blob
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');
      ctx.drawImage(img, 0, 0);

      // Clean up object URL
      URL.revokeObjectURL(objectUrl);

      // Convert canvas to PNG blob
      const pngBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create blob'));
        }, 'image/png');
      });

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob })
      ]);
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2000);
    } catch (error) {
      console.error('Failed to copy image:', error);
    } finally {
      setCopyingImage(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="text-center text-red-400">
            {t.common.error}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const translation = card.translations?.[0];
  if (!translation) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="text-center text-red-400">
            {t.common.error}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Get the best translation for abilities and keywords
  // Only use another translation if the primary one has NO text at all
  const getTranslationWithAbilities = () => {
    if (!card.translations) return translation;

    // First, try the primary translation
    const hasAbilities = (translation.abilities?.length ?? 0) > 0;
    const hasKeywords = (translation.keywordAbilities?.length ?? 0) > 0;
    const hasText = !!translation.text;

    // If primary translation has abilities/keywords, or has text (which includes the content), use it
    // Don't mix abilities from another language with text from the primary language
    if (hasAbilities || hasKeywords || hasText) {
      return translation;
    }

    // Only if primary translation has no abilities AND no text, try to find another one
    const translationWithData = card.translations.find(
      t => (t.abilities?.length ?? 0) > 0 || (t.keywordAbilities?.length ?? 0) > 0
    );

    return translationWithData || translation;
  };

  // activeTranslation is used for abilities (may differ from translation only if primary has no text)
  const activeTranslation = getTranslationWithAbilities();

  const typeColors: Record<string, string> = {
    CHARACTER: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    ACTION: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    ITEM: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    LOCATION: 'bg-green-500/20 text-green-400 border-green-500/30',
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO
        title={translation.fullName}
        description={translation.text || translation.flavorText || ''}
        path={`/cards/${card.id}`}
      />
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Back button */}
        <button
          onClick={() => {
            // Check if there's navigation history, otherwise go to /cards
            if (window.history.state?.idx > 0) {
              navigate(-1);
            } else {
              navigate('/cards');
            }
          }}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft size={20} />
          {t.common.back}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column - Card image */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 2xl:max-w-[460px] 2xl:mx-auto">
              <div
                ref={cardRef}
                className="relative group"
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
                  {/* Placeholder while image is loading */}
                  {!imageLoaded && (
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl animate-pulse flex items-center justify-center z-10">
                      <Loader2 className="w-12 h-12 text-gray-500 animate-spin" />
                    </div>
                  )}
                  <img
                    src={getProxiedImageUrl(translation.imageUrl)}
                    alt={translation.fullName}
                    width={734}
                    height={1024}
                    {...{ fetchpriority: 'high' }}
                    className="w-full h-auto aspect-[734/1024] rounded-xl shadow-2xl cursor-pointer transition-shadow duration-300 select-none"
                    onClick={handleImageClick}
                    onMouseDown={handleLongPressStart}
                    onMouseUp={handleLongPressEnd}
                    onMouseLeave={handleLongPressEnd}
                    onTouchStart={handleLongPressStart}
                    onTouchEnd={handleLongPressEnd}
                    onContextMenu={(e) => e.preventDefault()}
                    draggable={false}
                    onLoad={() => setImageLoaded(true)}
                    style={{
                      boxShadow: isHovering
                        ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                        : '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                    }}
                  />
                  {/* Foil shine — holographic rainbow layer */}
                  <div
                    className="absolute inset-0 rounded-xl pointer-events-none"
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
                    className="absolute inset-0 rounded-xl pointer-events-none"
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
                    className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden"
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
                        animation: 'idle-foil 6s ease-in-out infinite',
                      }}
                    />
                    <style>{`
                      @keyframes idle-foil {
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
                <button
                  onClick={handleCopyImage}
                  disabled={copyingImage}
                  className="absolute top-3 right-3 p-2 bg-gray-900/80 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-800"
                  title={t.cardDetails.copyImage}
                >
                  {copyingImage ? (
                    <Loader2 size={18} className="animate-spin text-white" />
                  ) : copiedImage ? (
                    <Check size={18} className="text-green-400" />
                  ) : (
                    <Copy size={18} className="text-white" />
                  )}
                </button>
              </div>

              {/* Set info */}
              <div className="mt-4 text-center text-sm text-gray-400">
                {formatSetReference(card.setCode)} • {formatCardNumber(card.number, card.variant)}
              </div>

              {/* Language selector */}
              {availableLanguages.length > 1 && (
                <div className="mt-4">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Globe size={14} className="text-gray-400" />
                    <span className="text-xs text-gray-400 uppercase tracking-wide">{t.cardDetails.cardLanguage}</span>
                  </div>
                  <div className="flex justify-center gap-2">
                    {availableLanguages.map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setSelectedCardLanguage(lang)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          selectedCardLanguage === lang
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                        title={LANGUAGE_NAMES[lang]}
                      >
                        <span className="mr-1">{LANGUAGE_FLAGS[lang]}</span>
                        {lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* CardMarket prices */}
              {card.cardMarketPrices && card.cardMarketPrices.length > 0 && (() => {
                // Get prices for the selected card language, fallback to first available
                const currentLanguagePrices = card.cardMarketPrices.find(
                  (price) => price.language === selectedCardLanguage
                ) || card.cardMarketPrices[0];

                if (!currentLanguagePrices) return null;

                return (
                  <div className="mt-4 bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">{t.cardDetails.prices}</h3>
                      <div className="flex items-center gap-2">
                        {card.cardMarketUrl && (
                          <a
                            href={getCardMarketUrlWithLanguage(card.cardMarketUrl, selectedCardLanguage)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
                          >
                            {t.cardDetails.viewOnCardMarket}
                            <ExternalLink size={14} />
                          </a>
                        )}
                        {isAuthenticated && card.cardMarketUrl && !isEditingCardMarketUrl && (
                          <button
                            onClick={() => {
                              setCardMarketUrlInput(card.cardMarketUrl || '');
                              setIsEditingCardMarketUrl(true);
                            }}
                            className="text-gray-400 hover:text-purple-400 transition-colors"
                            title={t.cardDetails.editCardMarketUrl}
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    {isEditingCardMarketUrl && (
                      <div className="mb-3 flex gap-2">
                        <input
                          type="url"
                          value={cardMarketUrlInput}
                          onChange={(e) => setCardMarketUrlInput(e.target.value)}
                          placeholder={t.cardDetails.cardMarketUrlPlaceholder}
                          className="flex-1 bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                        />
                        <button
                          onClick={() => {
                            if (id) updateCardMarketUrlMutation.mutate({ cardId: id, url: cardMarketUrlInput || null });
                          }}
                          disabled={updateCardMarketUrlMutation.isPending}
                          className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg disabled:opacity-50 flex items-center gap-1"
                        >
                          {updateCardMarketUrlMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        </button>
                        <button
                          onClick={() => { setIsEditingCardMarketUrl(false); setCardMarketUrlInput(''); }}
                          className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg flex items-center gap-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                    {updateCardMarketUrlMutation.isError && (
                      <div className="mb-3 text-sm text-red-400">{t.cardDetails.cardMarketUrlError}</div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      {currentLanguagePrices.avg !== null && (
                        <div>
                          <div className="text-xs text-gray-400">{t.cardDetails.priceAvg}</div>
                          <div className="text-white font-semibold">{Number(currentLanguagePrices.avg).toFixed(2)}€</div>
                        </div>
                      )}
                      {card.hasNonFoil && currentLanguagePrices.trend !== null && (
                        <div>
                          <div className="text-xs text-gray-400">{t.cardDetails.priceTrend}</div>
                          <div className="text-white font-semibold">{Number(currentLanguagePrices.trend).toFixed(2)}€</div>
                        </div>
                      )}
                      {card.hasNonFoil && currentLanguagePrices.low !== null && (
                        <div>
                          <div className="text-xs text-gray-400">{t.cardDetails.priceLow}</div>
                          <div className="text-white font-semibold">{Number(currentLanguagePrices.low).toFixed(2)}€</div>
                        </div>
                      )}
                      {currentLanguagePrices.lowFoil !== null && (
                        <div>
                          <div className="text-xs text-gray-400">{t.cardDetails.priceLowFoil}</div>
                          <div className="text-white font-semibold">{Number(currentLanguagePrices.lowFoil).toFixed(2)}€</div>
                        </div>
                      )}
                      {currentLanguagePrices.trendFoil !== null && (
                        <div>
                          <div className="text-xs text-gray-400">{t.cardDetails.priceTrendFoil}</div>
                          <div className="text-white font-semibold">{Number(currentLanguagePrices.trendFoil).toFixed(2)}€</div>
                        </div>
                      )}
                    </div>
                    {currentLanguagePrices.lastUpdated && (
                      <div className="mt-3 text-xs text-gray-500">
                        {t.cardDetails.lastUpdated}: {new Date(currentLanguagePrices.lastUpdated).toLocaleDateString(language)}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* CardMarket link + Add/Edit when no prices exist */}
              {(!card.cardMarketPrices || card.cardMarketPrices.length === 0) && (card.cardMarketUrl || isAuthenticated) && (
                <div className="mt-4 bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                  {/* Show link + edit button when URL exists and not editing */}
                  {card.cardMarketUrl && !isEditingCardMarketUrl && (
                    <div className="flex items-center justify-between">
                      <a
                        href={getCardMarketUrlWithLanguage(card.cardMarketUrl, selectedCardLanguage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
                      >
                        {t.cardDetails.viewOnCardMarket}
                        <ExternalLink size={14} />
                      </a>
                      {isAuthenticated && (
                        <button
                          onClick={() => {
                            setCardMarketUrlInput(card.cardMarketUrl || '');
                            setIsEditingCardMarketUrl(true);
                          }}
                          className="text-gray-400 hover:text-purple-400 transition-colors"
                          title={t.cardDetails.editCardMarketUrl}
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </div>
                  )}
                  {/* Show add button when no URL and not editing */}
                  {!card.cardMarketUrl && !isEditingCardMarketUrl && isAuthenticated && (
                    <button
                      onClick={() => {
                        setCardMarketUrlInput('');
                        setIsEditingCardMarketUrl(true);
                      }}
                      className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition-colors"
                    >
                      <Plus size={14} />
                      {t.cardDetails.addCardMarketUrl}
                    </button>
                  )}
                  {/* Edit form */}
                  {isEditingCardMarketUrl && (
                    <>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={cardMarketUrlInput}
                          onChange={(e) => setCardMarketUrlInput(e.target.value)}
                          placeholder={t.cardDetails.cardMarketUrlPlaceholder}
                          className="flex-1 bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                        />
                        <button
                          onClick={() => {
                            if (id) updateCardMarketUrlMutation.mutate({ cardId: id, url: cardMarketUrlInput || null });
                          }}
                          disabled={updateCardMarketUrlMutation.isPending}
                          className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg disabled:opacity-50 flex items-center gap-1"
                        >
                          {updateCardMarketUrlMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        </button>
                        <button
                          onClick={() => { setIsEditingCardMarketUrl(false); setCardMarketUrlInput(''); }}
                          className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg flex items-center gap-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      {updateCardMarketUrlMutation.isError && (
                        <div className="mt-2 text-sm text-red-400">{t.cardDetails.cardMarketUrlError}</div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right column - Card details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title and type */}
            <div>
              <h1 className="text-3xl font-bold text-white mb-3">{translation.fullName}</h1>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${typeColors[card.type] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
                  {t.cardType[card.type as keyof typeof t.cardType] || card.type}
                </span>
                <InkCost cost={card.cost} inkwell={card.inkwell} size="md" />
                <ColorIcons colors={card.colors} size="md" />
                <RarityIcon rarity={card.rarity} size="md" />
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${
                  card.coreAllowed
                    ? 'bg-green-500/20 text-green-400 border-green-500/30'
                    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                }`}>
                  {card.coreAllowed ? t.cardDetails.coreFormat : t.cardDetails.infinityOnly}
                </span>
                {errata && errata.length > 0 && (
                  <span className="px-3 py-1 rounded-full text-sm font-medium border bg-red-500/20 text-red-400 border-red-500/30">
                    {t.errata.badge}
                  </span>
                )}
              </div>
            </div>

            {/* Stats and Popularity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Stats */}
              {(card.strength !== null || card.willpower !== null || card.lore !== null) && (
                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Stats</h3>
                  <div className="flex gap-6">
                    {card.strength !== null && (
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{card.strength}</div>
                        <div className="text-xs text-gray-400">{t.cardDetails.strength}</div>
                      </div>
                    )}
                    {card.willpower !== null && (
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{card.willpower}</div>
                        <div className="text-xs text-gray-400">{t.cardDetails.willpower}</div>
                      </div>
                    )}
                    {card.lore !== null && (
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{card.lore}</div>
                        <div className="text-xs text-gray-400">{t.cardDetails.lore}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Popularity */}
              {popularity && (
                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">{t.cardDetails.popularity}</h3>
                  {popularity.deckCount === 0 ? (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-500">0%</div>
                      <div className="text-xs text-gray-500">{t.cardDetails.noDecksWithCard}</div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${
                        popularity.percentage >= 20 ? 'text-green-400' :
                        popularity.percentage >= 10 ? 'text-emerald-400' :
                        popularity.percentage >= 5 ? 'text-yellow-400' :
                        popularity.percentage >= 2 ? 'text-orange-400' :
                        'text-gray-400'
                      }`}>
                        {popularity.percentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-400 flex items-center justify-center gap-1">
                        <span>
                          {popularity.deckCount === 1
                            ? t.cardDetails.presentInDecksSingular.replace('{count}', popularity.deckCount.toString())
                            : t.cardDetails.presentInDecks.replace('{count}', popularity.deckCount.toString())
                          }
                        </span>
                        <ColorIcons colors={card.colors} size="sm" />
                        <span className="text-gray-500">
                          ({popularity.format === 'CORE' ? 'Core' : 'Infinity'})
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            popularity.percentage >= 20 ? 'bg-green-400' :
                            popularity.percentage >= 10 ? 'bg-emerald-400' :
                            popularity.percentage >= 5 ? 'bg-yellow-400' :
                            popularity.percentage >= 2 ? 'bg-orange-400' :
                            'bg-gray-400'
                          }`}
                          style={{ width: `${Math.min(popularity.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Abilities text and Flavor text */}
            {((activeTranslation.abilities && activeTranslation.abilities.length > 0) || translation.text || translation.flavorText) && (
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">{t.cardDetails.text}</h3>
                <div className="space-y-2">
                  {activeTranslation.abilities && activeTranslation.abilities.length > 0 ? (() => {
                    // Check if text contains more than just the abilities (e.g., for songs)
                    let remainingText = translation.text || '';
                    activeTranslation.abilities.forEach(ability => {
                      remainingText = remainingText.replace(ability, '').trim();
                    });

                    const keywordAbilities = activeTranslation.keywordAbilities || [];

                    // Function to highlight keyword abilities in text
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
                            const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            const regex = new RegExp(`${wordStart}(${escapedKeyword}(?:\\s+\\d+)?)${wordEnd}`, 'gi');
                            const segments = part.split(regex);

                            segments.forEach((segment, i) => {
                              if (i % 2 === 1) {
                                newParts.push(<strong key={`${keyword}-${i}-${Math.random()}`} className="font-bold text-amber-300">{segment}</strong>);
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

                    return (
                      <>
                        {activeTranslation.abilities.map((ability, index) => {
                          const matchWithParens = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*(?:\s+\d+)?(?:\s+[⟳◊¤⬡]+)?)\s+(\(.+?\))(.*)$/s);
                          const matchWithCostAndDash = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*)\s+((?:[⟳◊¤⬡]+\s*[,;]?\s*)?(?:\d+\s*[⟳◊¤⬡]+)?(?:\s*[,;]\s*.+?)?)?\s*[-–—]\s*(.+)$/s);
                          const matchWithSymbol = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*)\s*([⟳◊¤⬡]+)?\s*[-–—]\s*(.+)$/s);
                          const matchSimple = ability.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇŒ…'',.\u2019]+)*?)\s*([!?.:;…]?)\s+([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ](?:[a-zàâäéèêëïîôöùûüÿçœ]|\s+[a-zàâäéèêëïîôöùûüÿçœ]).+)$/s);

                          if (matchWithParens) {
                            return (
                              <div key={index} className="text-sm text-white">
                                <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                                  {matchWithParens[1].trim()}
                                </span>
                                <span className="ml-2 text-gray-400 italic">{highlightKeywords(matchWithParens[2])}</span>
                                {matchWithParens[3] && matchWithParens[3].trim() && <div className="mt-1">{highlightKeywords(matchWithParens[3].trim())}</div>}
                              </div>
                            );
                          } else if (matchWithCostAndDash) {
                            return (
                              <div key={index} className="text-sm text-white">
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
                            return (
                              <div key={index} className="text-sm text-white">
                                <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                                  {matchWithSymbol[1].trim()} {matchWithSymbol[2] || ''}
                                </span>
                                <span className="ml-2">{highlightKeywords(matchWithSymbol[3])}</span>
                              </div>
                            );
                          } else if (matchSimple) {
                            return (
                              <div key={index} className="text-sm text-white">
                                <span className="px-2 py-0.5 rounded text-white font-semibold" style={{ backgroundColor: '#594429' }}>
                                  {matchSimple[1].trim()}{matchSimple[2]}
                                </span>
                                <span className="ml-2">{highlightKeywords(matchSimple[3])}</span>
                              </div>
                            );
                          }

                          return <p key={index} className="text-sm text-white">{highlightKeywords(ability)}</p>;
                        })}
                        {/* Display remaining text that's not in abilities (e.g., song effects) */}
                        {remainingText && (
                          <p className="text-sm text-white">{remainingText}</p>
                        )}
                      </>
                    );
                  })() : (
                    // Fallback: display simple text if no abilities array
                    translation.text && (
                      <p className="text-sm text-white">{translation.text}</p>
                    )
                  )}
                </div>

                {/* Flavor Text - displayed below abilities with separator */}
                {translation.flavorText && (
                  <div className="mt-3 pt-3">
                    <div className="w-[70%] mb-3 h-px bg-gradient-to-r from-gray-600 to-transparent"></div>
                    <p className="text-sm italic text-gray-400">
                      {translation.flavorText}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Errata */}
            {errata && errata.length > 0 && (
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">{t.errata.sectionTitle}</h3>
                <div className="space-y-2">
                  {errata.map((e) => (
                    <ErrataEntry key={e.id} errata={e} />
                  ))}
                </div>
              </div>
            )}

            {/* Keywords */}
            {activeTranslation.keywordAbilities && activeTranslation.keywordAbilities.length > 0 && (
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">{t.cardDetails.keywords}</h3>
                <div className="flex flex-wrap gap-2">
                  {activeTranslation.keywordAbilities.map((keyword, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm font-medium border border-purple-500/30"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Alter Targets Section */}
            {activeTranslation.keywordAbilities && activeTranslation.keywordAbilities.length > 0 && (
              <AlterTargets
                cardId={card.id}
                keywordAbilities={activeTranslation.keywordAbilities}
              />
            )}

            {/* Collection, Wishlist, Trade Section - Tabs */}
            <div className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
              {/* Tab Headers */}
              {isAuthenticated ? (
                <>
                  <div className="flex border-b border-gray-700">
                    <button
                      onClick={() => setActiveCollectionTab('collection')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
                        activeCollectionTab === 'collection'
                          ? 'bg-purple-500/20 text-purple-400 border-b-2 border-purple-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      Collection
                    </button>
                    <button
                      onClick={() => setActiveCollectionTab('wishlist')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
                        activeCollectionTab === 'wishlist'
                          ? 'bg-pink-500/20 text-pink-400 border-b-2 border-pink-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                      {t.collection?.tabWishlist || 'Wishlist'}
                    </button>
                    <button
                      onClick={() => setActiveCollectionTab('trade')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
                        activeCollectionTab === 'trade'
                          ? 'bg-green-500/20 text-green-400 border-b-2 border-green-500'
                          : 'text-gray-400 hover:text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      {t.collection?.tabTrade || 'Trade'}
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="p-4">
                    {/* Collection Tab Content */}
                    {activeCollectionTab === 'collection' && (
                      <div className="space-y-2">
                        {reprints && reprints.length > 0 ? (
                          reprints.map((reprint, index) => {
                            const query = reprintCollectionQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === card.setCode &&
                                                 reprint.number === card.number &&
                                                 (reprint.variant || '') === (card.variant || '');

                            return (
                              <div key={index} className={`flex items-center justify-between rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-purple-500/20 border border-purple-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                {isCurrentCard ? (
                                  <span className="text-sm font-mono flex items-center gap-2">
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </span>
                                ) : (
                                  <Link
                                    to={`/cards/${reprint.id}`}
                                    className="text-sm font-mono flex items-center gap-2 hover:text-purple-400 transition-colors"
                                  >
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </Link>
                                )}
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
                              {formatSetReference(card.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(card.number, card.variant)}</span>
                            </span>
                            <CardQuantityControl
                              cardId={card.id}
                              initialQuantity={0}
                              initialFoilQuantity={0}
                              hasNonFoil={card.hasNonFoil}
                              hasFoil={card.hasFoil}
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
                            const query = reprintCollectionQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === card.setCode &&
                                                 reprint.number === card.number &&
                                                 (reprint.variant || '') === (card.variant || '');

                            return (
                              <div key={`wishlist-${index}`} className={`flex items-center justify-between rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-pink-500/20 border border-pink-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                {isCurrentCard ? (
                                  <span className="text-sm font-mono flex items-center gap-2">
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </span>
                                ) : (
                                  <Link
                                    to={`/cards/${reprint.id}`}
                                    className="text-sm font-mono flex items-center gap-2 hover:text-pink-400 transition-colors"
                                  >
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </Link>
                                )}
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
                              {formatSetReference(card.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(card.number, card.variant)}</span>
                            </span>
                            <WishlistQuantityControl
                              cardId={card.id}
                              initialWishQuantity={0}
                              initialWishFoilQuantity={0}
                              hasNonFoil={card.hasNonFoil}
                              hasFoil={card.hasFoil}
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
                            const query = reprintCollectionQueries[index];
                            const collectionInfo = query?.data;
                            const isCurrentCard = reprint.setCode === card.setCode &&
                                                 reprint.number === card.number &&
                                                 (reprint.variant || '') === (card.variant || '');

                            return (
                              <div key={`trade-${index}`} className={`flex items-center justify-between rounded-lg p-2 ${
                                isCurrentCard
                                  ? 'bg-green-500/20 border border-green-500/30'
                                  : 'bg-gray-700/50'
                              }`}>
                                {isCurrentCard ? (
                                  <span className="text-sm font-mono flex items-center gap-2">
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </span>
                                ) : (
                                  <Link
                                    to={`/cards/${reprint.id}`}
                                    className="text-sm font-mono flex items-center gap-2 hover:text-green-400 transition-colors"
                                  >
                                    {formatSetReference(reprint.setCode)}{' '}
                                    <span className="text-gray-400">#{formatCardNumber(reprint.number, reprint.variant)}</span>
                                  </Link>
                                )}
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
                              {formatSetReference(card.setCode)}{' '}
                              <span className="text-gray-400">#{formatCardNumber(card.number, card.variant)}</span>
                            </span>
                            <TradeQuantityControl
                              cardId={card.id}
                              initialTradeQuantity={0}
                              initialTradeFoilQuantity={0}
                              hasNonFoil={card.hasNonFoil}
                              hasFoil={card.hasFoil}
                              queryClient={queryClient}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-4">
                  <div className="flex items-center gap-2 text-purple-400 mb-3">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <span className="text-sm font-semibold uppercase tracking-wide">Collection</span>
                  </div>
                  <p className="text-sm text-gray-400 italic">
                    {t.cardDetails.signInToManageCollection}
                  </p>
                </div>
              )}
            </div>

            <CardDecksSection cardId={card.id} />

            {/* Additional info */}
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700 space-y-3">
              {translation.cardIdentifier && (
                <div className="flex justify-between">
                  <span className="text-gray-400">{t.cardDetails.cardIdentifier}</span>
                  <span className="text-white">{translation.cardIdentifier}</span>
                </div>
              )}
              {translation.subtypes && translation.subtypes.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-400">{t.cardDetails.subtypes}</span>
                  <span className="text-white">{translation.subtypes.join(', ')}</span>
                </div>
              )}
              {translation.story && (
                <div className="flex justify-between">
                  <span className="text-gray-400">{t.cardDetails.story}</span>
                  <span className="text-white">{translation.story}</span>
                </div>
              )}
              {card.artists && card.artists.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-400">{t.cardDetails.artists}</span>
                  <span className="text-white">{card.artists.join(', ')}</span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* All versions gallery */}
        {reprints && reprints.length > 1 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-white mb-6">{t.cardDetails.allVersions}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {reprints.map((reprint) => (
                <Link
                  key={reprint.id}
                  to={`/cards/${reprint.id}`}
                  className={`relative group block overflow-hidden rounded-xl ${reprint.id === card.id ? 'ring-2 ring-purple-500' : ''}`}
                >
                  <img
                    src={getProxiedImageUrl(reprint.imageUrl)}
                    alt={`${reprint.fullName} - ${formatSetReference(reprint.setCode)}`}
                    className="w-full rounded-xl shadow-lg transition-transform group-hover:scale-105"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 pb-4 pt-6 rounded-b-xl transition-transform group-hover:scale-105 origin-bottom">
                    <div className="text-xs text-white font-medium text-center">
                      {formatSetReference(reprint.setCode)} • {formatCardNumber(reprint.number, reprint.variant)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />

      {/* Fullscreen image modal with interactive foil effect */}
      {showFullscreen && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 animate-fade-in cursor-pointer"
          onClick={() => setShowFullscreen(false)}
        >
          <button
            onClick={() => setShowFullscreen(false)}
            className="absolute top-4 right-4 text-white/70 hover:text-white text-4xl font-light transition-colors z-10"
          >
            ×
          </button>
          <div
            ref={fsCardRef}
            className="relative"
            style={{ perspective: '1200px' }}
            onMouseMove={handleFsMouseMove}
            onMouseEnter={() => setFsHovering(true)}
            onMouseLeave={handleFsMouseLeave}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${fsTransform.rotateX}deg) rotateY(${fsTransform.rotateY}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <img
                src={getProxiedImageUrl(translation.imageUrl)}
                alt={translation.fullName}
                className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
              />
              {/* Foil shine — holographic rainbow */}
              <div
                className="absolute inset-0 rounded-lg pointer-events-none"
                style={{
                  backgroundImage: `repeating-linear-gradient(
                    ${fsPointer.x * 3 - 100}deg,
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
                  backgroundPosition: `${fsPointer.x}% ${fsPointer.y}%`,
                  mixBlendMode: 'color-dodge',
                  filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
                  opacity: fsHovering ? 0.6 : 0,
                  transition: 'opacity 0.4s ease',
                }}
              />
              {/* Foil glare — radial light */}
              <div
                className="absolute inset-0 rounded-lg pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(
                    farthest-corner circle at ${fsPointer.x}% ${fsPointer.y}%,
                    rgba(255, 255, 255, 0.65) 10%,
                    rgba(255, 255, 255, 0.2) 30%,
                    rgba(0, 0, 0, 0.4) 70%
                  )`,
                  mixBlendMode: 'overlay',
                  opacity: fsHovering ? 0.5 : 0,
                  transition: 'opacity 0.4s ease',
                }}
              />
              {/* Idle foil animation when not hovering */}
              <div
                className="absolute inset-0 rounded-lg pointer-events-none overflow-hidden"
                style={{
                  opacity: fsHovering ? 0 : 1,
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
                    animation: 'idle-foil 6s ease-in-out infinite',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

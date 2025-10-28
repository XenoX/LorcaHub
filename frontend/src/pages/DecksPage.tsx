import { useState, useEffect, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DeckCard } from '../components/decks/DeckCard';
import { CreateDeckModal } from '../components/decks/CreateDeckModal';
import { ImportDecksModal } from '../components/decks/ImportDecksModal';
import { DeckFormat, DECK_ARCHETYPES } from '../types/deck.types';
import { LORCANA_COLORS } from '../types/card.types';
import { ColorIcon } from '../components/cards/ColorIcon';
import { exportDecksAsJSON, downloadJSON } from '../utils/deckExport';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DeckCompareProvider, useDeckCompare } from '../contexts/DeckCompareContext';
import { FloatingCompareButton } from '../components/decks/FloatingCompareButton';

type TabType = 'community' | 'official' | 'myDecks';

// Helper functions to sync filters with URL
const filtersToSearchParams = (
  tab: TabType,
  format: DeckFormat | undefined,
  colors: string[],
  tags: string[],
  liked: boolean,
  collectionRange: [number, number]
): URLSearchParams => {
  const params = new URLSearchParams();

  // Only add tab if not default (community)
  if (tab !== 'community') params.set('tab', tab);

  if (format) params.set('format', format);
  if (colors.length > 0) params.set('colors', colors.join(','));
  if (tags.length > 0) params.set('tags', tags.join(','));
  if (liked) params.set('liked', 'true');

  // Only add collection range if not default [0, 100]
  if (collectionRange[0] !== 0 || collectionRange[1] !== 100) {
    params.set('collectionMin', collectionRange[0].toString());
    params.set('collectionMax', collectionRange[1].toString());
  }

  return params;
};

const searchParamsToFilters = (params: URLSearchParams) => {
  const tab = (params.get('tab') as TabType) || 'community';
  const format = (params.get('format') as DeckFormat | null) || undefined;
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const tags = params.get('tags')?.split(',').filter(Boolean) || [];
  const liked = params.get('liked') === 'true';

  const collectionMin = parseInt(params.get('collectionMin') || '0', 10);
  const collectionMax = parseInt(params.get('collectionMax') || '100', 10);
  const collectionRange: [number, number] = [collectionMin, collectionMax];

  return { tab, format, colors, tags, liked, collectionRange };
};

function DecksPageContent() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);

  // Deck comparison context
  const { isSelected, toggleDeckSelection, canSelectMore } = useDeckCompare();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('community');
  const [formatFilter, setFormatFilter] = useState<DeckFormat | undefined>(undefined);
  const [colorFilters, setColorFilters] = useState<string[]>([]);
  const [tagFilters, setTagFilters] = useState<string[]>([]);
  const [showOnlyLiked, setShowOnlyLiked] = useState(false);
  const [collectionPercentageRange, setCollectionPercentageRange] = useState<[number, number]>([0, 100]);

  // Initialize filters from URL on mount
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);
    setActiveTab(urlFilters.tab);
    setFormatFilter(urlFilters.format);
    setColorFilters(urlFilters.colors);
    setTagFilters(urlFilters.tags);
    setShowOnlyLiked(urlFilters.liked);
    setCollectionPercentageRange(urlFilters.collectionRange);
    setIsInitialized(true);
  }, []); // Only run once on mount

  // Update URL when filters change
  useEffect(() => {
    if (isInitialized) {
      const params = filtersToSearchParams(
        activeTab,
        formatFilter,
        colorFilters,
        tagFilters,
        showOnlyLiked,
        collectionPercentageRange
      );
      setSearchParams(params, { replace: true });
    }
  }, [activeTab, formatFilter, colorFilters, tagFilters, showOnlyLiked, collectionPercentageRange, isInitialized, setSearchParams]);

  // Ref for infinite scroll observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Build query parameters based on filters
  // Sort colors to match canonical order for exact matching
  const sortedColorFilters = colorFilters.length > 0 && colorFilters.length < LORCANA_COLORS.length
    ? [...colorFilters].sort((a, b) => LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) - LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number]))
    : undefined;

  const queryParams = {
    format: formatFilter,
    colors: sortedColorFilters,
    archetypes: tagFilters.length > 0 ? tagFilters : undefined,
    showOnlyLiked: activeTab === 'community' && showOnlyLiked ? true : undefined,
    showOnlyOfficial: activeTab === 'official' ? true : activeTab === 'community' ? false : undefined,
    limit: 20,
  };

  // Fetch decks with pagination
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['decks', activeTab, queryParams],
    queryFn: ({ pageParam = 0 }) => {
      if (activeTab === 'community' || activeTab === 'official') {
        return deckService.getPublicDecks({ ...queryParams, offset: pageParam });
      } else {
        // Only fetch user decks if authenticated
        if (!user) {
          return Promise.resolve({ decks: [], total: 0, hasMore: false });
        }
        return deckService.getAllDecks({ ...queryParams, offset: pageParam });
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.reduce((acc, page) => acc + page.decks.length, 0);
    },
    enabled: activeTab === 'community' || activeTab === 'official' || !!user,
    initialPageParam: 0,
  });

  // Flatten all pages into a single array
  const allDecks = data?.pages.flatMap(page => page.decks) ?? [];

  // Filter by collection percentage (frontend only)
  const decks = user && (collectionPercentageRange[0] > 0 || collectionPercentageRange[1] < 100)
    ? allDecks.filter(deck => {
        if (deck.collectionPercentage === undefined) return true; // Show decks without collection data
        return deck.collectionPercentage >= collectionPercentageRange[0] &&
               deck.collectionPercentage <= collectionPercentageRange[1];
      })
    : allDecks;

  // Toggle color filter
  const toggleColorFilter = (color: string) => {
    setColorFilters(prev => {
      const newFilters = prev.includes(color)
        ? prev.filter(c => c !== color)
        : [...prev, color];

      // If all colors are selected, clear filters (equivalent to "All")
      if (newFilters.length === LORCANA_COLORS.length) {
        return [];
      }

      return newFilters;
    });
  };

  // Toggle tag filter
  const toggleTagFilter = (tag: string) => {
    setTagFilters(prev => {
      const newFilters = prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag];

      // If all tags are selected, clear filters (equivalent to "All")
      if (newFilters.length === DECK_ARCHETYPES.length) {
        return [];
      }

      return newFilters;
    });
  };

  // Delete deck mutation
  const deleteMutation = useMutation({
    mutationFn: (deckId: string) => deckService.deleteDeck(deckId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const handleDeleteDeck = (deckId: string) => {
    deleteMutation.mutate(deckId);
  };

  const handleCreateDeckClick = () => {
    if (!user) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
    } else {
      setIsCreateModalOpen(true);
    }
  };

  const handleDeckCreated = (deckId: string) => {
    // Navigate to the newly created deck with edit tab active
    navigate(`/decks/${deckId}?tab=edit`);
  };

  const handleExportAllDecks = () => {
    if (!decks || decks.length === 0) return;

    const jsonContent = exportDecksAsJSON(decks);
    const filename = `my_lorcahub_decks_${new Date().toISOString().split('T')[0]}.json`;
    downloadJSON(jsonContent, filename);
  };

  // Infinite scroll: observe the loadMoreRef element
  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <SEO
        title={t.seo.decks.title}
        description={t.seo.decks.description}
        path="/decks"
        keywords={t.seo.decks.keywords}
      />
      <Header />

      <div className="container mx-auto px-4 md:px-0 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600">{t.decks.title}</h1>
          <div className="flex flex-wrap gap-3">
            {/* Import decks button - only visible in "My Decks" tab */}
            {activeTab === 'myDecks' && user && (
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {t.decks.importAllDecks}
              </button>
            )}
            {/* Export all decks button - only visible in "My Decks" tab */}
            {activeTab === 'myDecks' && user && decks && decks.length > 0 && (
              <button
                onClick={handleExportAllDecks}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t.decks.exportAllDecks}
              </button>
            )}
            <button
              onClick={handleCreateDeckClick}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
            >
              + {t.decks.createDeck}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="flex bg-gray-700 rounded-lg p-1 w-full md:inline-flex md:w-auto">
            <button
              onClick={() => setActiveTab('community')}
              className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                activeTab === 'community'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.decks.communityDecks}
            </button>
            <button
              onClick={() => setActiveTab('official')}
              className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                activeTab === 'official'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.decks.officialDecks}
            </button>
            <button
              onClick={() => setActiveTab('myDecks')}
              className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                activeTab === 'myDecks'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.decks.myDecks}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Color filter */}
            <div className="flex flex-col gap-2 w-full md:w-auto">
              <label className="text-sm font-medium text-gray-300">
                {t.filters.colors}
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setColorFilters([])}
                  className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                    colorFilters.length === 0
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {t.common.all}
                </button>
                {LORCANA_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => toggleColorFilter(color)}
                    className={`p-2 rounded-lg transition ${
                      colorFilters.includes(color)
                        ? 'bg-purple-600 ring-2 ring-purple-400'
                        : 'bg-gray-800 hover:bg-gray-700'
                    }`}
                    title={color}
                  >
                    <ColorIcon color={color} size="md" />
                  </button>
                ))}
              </div>
            </div>

            {/* Format filter */}
            <div className="flex flex-col gap-2 w-full md:w-auto">
              <label className="text-sm font-medium text-gray-300">
                {t.filters.format}
              </label>
              <div className="flex bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setFormatFilter(undefined)}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                    formatFilter === undefined
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.common.all}
                </button>
                <button
                  onClick={() => setFormatFilter(DeckFormat.INFINITY)}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                    formatFilter === DeckFormat.INFINITY
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  Infinity
                </button>
                <button
                  onClick={() => setFormatFilter(DeckFormat.CORE)}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 ${
                    formatFilter === DeckFormat.CORE
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  Core
                </button>
              </div>
            </div>

            {/* Liked filter - only visible in community tab when logged in */}
            {activeTab === 'community' && user && (
              <div className="flex flex-col gap-2 w-full md:w-auto">
                <label className="text-sm font-medium text-gray-300">
                  {t.decks.myLikes || 'Mes Likes'}
                </label>
                <button
                  onClick={() => setShowOnlyLiked(!showOnlyLiked)}
                  className={`px-4 py-3 rounded-lg font-semibold transition flex items-center gap-2 ${
                    showOnlyLiked
                      ? 'bg-red-600 text-white ring-2 ring-red-400'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <svg
                    className="w-5 h-5"
                    fill={showOnlyLiked ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  {showOnlyLiked ? (t.decks.showAll || 'Tous') : (t.decks.showLiked || 'Mes Likes')}
                </button>
              </div>
            )}

          </div>

          {/* Tags and collection percentage filters */}
          <div className="flex flex-col md:flex-row items-start justify-between gap-6">
            {/* Tags filter */}
            <div className="flex flex-col gap-2 w-full md:flex-1">
              <label className="text-sm font-medium text-gray-300">
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setTagFilters([])}
                  className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                    tagFilters.length === 0
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {t.common.all}
                </button>
                {DECK_ARCHETYPES.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTagFilter(tag)}
                    className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                      tagFilters.includes(tag)
                        ? 'bg-purple-600 text-white ring-2 ring-purple-400'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Collection percentage filter - only visible when logged in */}
            {user && (
              <div className="flex flex-col gap-2 w-full md:w-auto">
                <label className="text-sm font-medium text-gray-300">
                  {t.decks.collectionPercentage || 'Pourcentage de possession'}
                </label>
                <div className="flex flex-col gap-2 bg-gray-800 p-3 rounded-lg w-full md:min-w-[240px]">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300 text-xs">{collectionPercentageRange[0]}%</span>
                    <span className="text-gray-400 text-xs">→</span>
                    <span className="text-gray-300 text-xs">{collectionPercentageRange[1]}%</span>
                  </div>
                  <div className="relative h-1.5">
                    <div className="absolute w-full h-1.5 bg-gray-700 rounded"></div>
                    <div
                      className="absolute h-1.5 bg-purple-600 rounded"
                      style={{
                        left: `${collectionPercentageRange[0]}%`,
                        width: `${collectionPercentageRange[1] - collectionPercentageRange[0]}%`,
                      }}
                    ></div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={collectionPercentageRange[0]}
                      onChange={(e) => {
                        const newMin = Number(e.target.value);
                        if (newMin <= collectionPercentageRange[1]) {
                          setCollectionPercentageRange([newMin, collectionPercentageRange[1]]);
                        }
                      }}
                      className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-purple-600 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:bg-purple-600 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                    />
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={collectionPercentageRange[1]}
                      onChange={(e) => {
                        const newMax = Number(e.target.value);
                        if (newMax >= collectionPercentageRange[0]) {
                          setCollectionPercentageRange([collectionPercentageRange[0], newMax]);
                        }
                      }}
                      className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-purple-600 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:bg-purple-600 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                    />
                  </div>
                  {(collectionPercentageRange[0] > 0 || collectionPercentageRange[1] < 100) && (
                    <button
                      onClick={() => setCollectionPercentageRange([0, 100])}
                      className="text-[10px] text-purple-400 hover:text-purple-300 transition"
                    >
                      {t.common.reset || 'Réinitialiser'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Deck list */}
        {isLoading ? (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        ) : decks && decks.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks.map((deck) => (
                <DeckCard
                  key={deck.id}
                  deck={deck}
                  onDelete={user && deck.userId === user.id ? handleDeleteDeck : undefined}
                  showCreator={activeTab === 'community' || activeTab === 'official'}
                  isSelected={isSelected(deck.id)}
                  onToggleSelect={toggleDeckSelection}
                  canSelectMore={canSelectMore()}
                />
              ))}
            </div>

            {/* Infinite scroll trigger */}
            {hasNextPage && (
              <div ref={loadMoreRef} className="flex justify-center py-8">
                {isFetchingNextPage && (
                  <LoadingSpinner size="md" />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            {/* Show login prompt if not authenticated and in "My Decks" tab */}
            {!user && activeTab === 'myDecks' ? (
              <div className="max-w-md mx-auto">
                <div className="text-gray-400 text-xl mb-4">{t.decks.loginToManageDecks}</div>
                <p className="text-gray-500 mb-8">{t.decks.loginPromptMessage}</p>
                <div className="flex gap-4 justify-center">
                  <a
                    href="/login"
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    {t.decks.loginButton}
                  </a>
                </div>
              </div>
            ) : activeTab === 'official' ? (
              <div>
                <div className="text-gray-400 text-xl mb-4">{t.decks.noOfficialDecks}</div>
              </div>
            ) : activeTab === 'community' ? (
              <div>
                <div className="text-gray-400 text-xl mb-4">{t.decks.noCommunityDecks}</div>
              </div>
            ) : (
              <div>
                <p className="text-gray-400 text-xl mb-8">{t.decks.createFirst}</p>
                {user && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
                  >
                    {t.decks.createDeck}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create deck modal */}
      <CreateDeckModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleDeckCreated}
      />

      {/* Import decks modal */}
      <ImportDecksModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['decks'] });
        }}
      />

      {/* Floating compare button */}
      <FloatingCompareButton />

      <Footer />
    </div>
  );
}

// Wrapper component with DeckCompareProvider
export function DecksPage() {
  return (
    <DeckCompareProvider>
      <DecksPageContent />
    </DeckCompareProvider>
  );
}

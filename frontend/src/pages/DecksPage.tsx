import { useState, useEffect, useRef, useCallback } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DeckCard } from '../components/decks/DeckCard';
import { CreateDeckModal } from '../components/decks/CreateDeckModal';
import { DeckFormat, DECK_ARCHETYPES } from '../types/deck.types';
import { LORCANA_COLORS } from '../types/card.types';
import { ColorIcon } from '../components/cards/ColorIcon';

type TabType = 'community' | 'myDecks';

export function DecksPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('community');
  const [formatFilter, setFormatFilter] = useState<DeckFormat | undefined>(undefined);
  const [colorFilters, setColorFilters] = useState<string[]>([]);
  const [tagFilters, setTagFilters] = useState<string[]>([]);
  const [showOnlyLiked, setShowOnlyLiked] = useState(false);

  // Read tab from URL parameter on mount
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'myDecks' || tabParam === 'community') {
      setActiveTab(tabParam as TabType);
    }
  }, [searchParams]);

  // Ref for infinite scroll observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Build query parameters based on filters
  // Sort colors to match canonical order for exact matching
  const sortedColorFilters = colorFilters.length > 0 && colorFilters.length < LORCANA_COLORS.length
    ? [...colorFilters].sort((a, b) => LORCANA_COLORS.indexOf(a) - LORCANA_COLORS.indexOf(b))
    : undefined;

  const queryParams = {
    format: formatFilter,
    colors: sortedColorFilters,
    archetypes: tagFilters.length > 0 ? tagFilters : undefined,
    showOnlyLiked: activeTab === 'community' && showOnlyLiked ? true : undefined,
    limit: 20,
  };

  // Fetch decks with pagination
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery({
    queryKey: ['decks', activeTab, queryParams],
    queryFn: ({ pageParam = 0 }) => {
      if (activeTab === 'community') {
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
    enabled: activeTab === 'community' || !!user,
    initialPageParam: 0,
  });

  // Flatten all pages into a single array
  const decks = data?.pages.flatMap(page => page.decks) ?? [];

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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header />

      <div className="container mx-auto px-0 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-white">{t.decks.title}</h1>
          <button
            onClick={handleCreateDeckClick}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
          >
            + {t.decks.createDeck}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('community')}
            className={`px-6 py-3 rounded-lg font-semibold transition ${
              activeTab === 'community'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {t.decks.communityDecks}
          </button>
          <button
            onClick={() => setActiveTab('myDecks')}
            className={`px-6 py-3 rounded-lg font-semibold transition ${
              activeTab === 'myDecks'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {t.decks.myDecks}
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-6 mb-6">
          <div className="flex gap-6 items-start">
            {/* Color filter */}
            <div className="flex flex-col gap-2">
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
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-300">
                {t.filters.format}
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setFormatFilter(undefined)}
                  className={`px-4 py-3 rounded-lg font-semibold transition ${
                    formatFilter === undefined
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {t.common.all}
                </button>
                <button
                  onClick={() => setFormatFilter(DeckFormat.INFINITY)}
                  className={`px-4 py-3 rounded-lg font-semibold transition ${
                    formatFilter === DeckFormat.INFINITY
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  Infinity
                </button>
                <button
                  onClick={() => setFormatFilter(DeckFormat.CORE)}
                  className={`px-4 py-3 rounded-lg font-semibold transition ${
                    formatFilter === DeckFormat.CORE
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  Core
                </button>
              </div>
            </div>

            {/* Liked filter - only visible in community tab when logged in */}
            {activeTab === 'community' && user && (
              <div className="flex flex-col gap-2">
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

          {/* Tags filter */}
          <div className="flex flex-col gap-2">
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
        </div>

        {/* Deck list */}
        {isLoading ? (
          <div className="text-center text-white py-12">{t.cardList.loading}</div>
        ) : decks && decks.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks.map((deck) => (
                <DeckCard
                  key={deck.id}
                  deck={deck}
                  onDelete={user && deck.userId === user.id ? handleDeleteDeck : undefined}
                  showCreator={activeTab === 'community'}
                />
              ))}
            </div>

            {/* Infinite scroll trigger */}
            {hasNextPage && (
              <div ref={loadMoreRef} className="flex justify-center py-8">
                {isFetchingNextPage && (
                  <div className="text-gray-400">{t.cardList.loading}...</div>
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
    </div>
  );
}

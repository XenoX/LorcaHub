import { useState, useEffect, useRef, useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { deckService, type DecksResponse, type DecksSummaryResponse } from '../services/deckService';
import type { TeamDecksSummaryResponse } from '../types/deck.types';
import { teamService } from '../services/teamService';
import { creatorService } from '../services/creatorService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DeckCard } from '../components/decks/DeckCard';
import { DeckFilters, countAllActiveDeckFilters } from '../components/decks/DeckFilters';
import type { DeckFiltersType, SortOption } from '../components/decks/DeckFilters';
import type { SelectedFilter } from '../components/cards/CardSearchAutocomplete';
import { DeckFiltersContent } from '../components/decks/DeckFiltersContent';
import { MobileDecksBar } from '../components/decks/MobileDecksBar';
import { CreateDeckModal } from '../components/decks/CreateDeckModal';
import { toApiKind, type DeckKindFilter } from '../utils/deckKind';
import { BottomSheet } from '../components/collection/BottomSheet';
import { DeckFormat, type DeckListFormat, type DeckWithCards, type DeckSummary } from '../types/deck.types';
import { LORCANA_COLORS } from '../types/card.types';
import { exportDecksAsJSON, downloadJSON } from '../utils/deckExport';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DeckCompareProvider, useDeckCompare } from '../contexts/DeckCompareContext';
import { FloatingCompareButton } from '../components/decks/FloatingCompareButton';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { Globe, Crown, FolderOpen, UsersRound, Star, Layers } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DeckFolderBar } from '../components/decks/folders/DeckFolderBar';
import { TeamMemberRole, hasMinimumRole } from '../types/team.types';
import type { DeckFolderScope } from '../types/deck.types';
import { useToast } from '../contexts/ToastContext';
import { PageTitle } from '../components/common/PageHeader';

// Union type for deck list responses
type DecksListResponse = DecksResponse | DecksSummaryResponse;

type TabType = 'community' | 'official' | 'myDecks' | 'teamDecks' | 'following';

// Community shows decks only by default; the user's own and team spaces show decks and lists
const defaultKindForTab = (tab: TabType): DeckKindFilter =>
  tab === 'community' || tab === 'official' ? 'DECK' : 'ALL';

// Helper functions to sync filters with URL
const filtersToSearchParams = (
  tab: TabType,
  format: DeckListFormat | undefined,
  colors: string[],
  tags: string[],
  liked: boolean,
  collectionMin: number,
  sort: SortOption,
  cardSearch: SelectedFilter[],
  folder: string | undefined,
  kind: DeckKindFilter | undefined
): URLSearchParams => {
  const params = new URLSearchParams();

  // Only add tab if not default (community)
  if (tab !== 'community') params.set('tab', tab);

  if (format) params.set('format', format);
  if (colors.length > 0) params.set('colors', colors.join(','));
  if (tags.length > 0) params.set('tags', tags.join(','));
  if (liked) params.set('liked', 'true');

  // Only add collection min if not default (0)
  if (collectionMin > 0) {
    params.set('collectionMin', collectionMin.toString());
  }

  // Only add sort if not default
  if (sort !== 'default') {
    params.set('sort', sort);
  }

  // Only add cardSearch if not empty
  if (cardSearch.length > 0) {
    params.set('cardSearch', JSON.stringify(cardSearch));
  }

  // Selected deck folder (My decks / Team decks tabs)
  if (folder) params.set('folder', folder);

  // Decks / lists, only when it differs from the tab default
  if (kind && kind !== defaultKindForTab(tab)) params.set('kind', kind);

  return params;
};

const searchParamsToFilters = (params: URLSearchParams) => {
  const tab = (params.get('tab') as TabType) || 'community';
  const formatParam = params.get('format');
  const format: DeckListFormat | undefined =
    formatParam === DeckFormat.CORE || formatParam === DeckFormat.INFINITY || formatParam === 'COCONUT' ? formatParam : undefined;
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const tags = params.get('tags')?.split(',').filter(Boolean) || [];
  const liked = params.get('liked') === 'true';
  const collectionMin = parseInt(params.get('collectionMin') || '0', 10);
  const sort = (params.get('sort') as SortOption) || 'default';

  // Parse cardSearch from JSON
  const cardSearchParam = params.get('cardSearch');
  const cardSearch: SelectedFilter[] = cardSearchParam ? JSON.parse(cardSearchParam) : [];

  const folder = params.get('folder') || undefined;

  const kindParam = params.get('kind');
  const kind: DeckKindFilter | undefined =
    kindParam === 'DECK' || kindParam === 'LIST' || kindParam === 'ALL' ? kindParam : undefined;

  return { tab, format, colors, tags, liked, collectionMin, sort, cardSearch, folder, kind };
};

function DecksPageContent() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);
  const isMobile = useIsMobileDevice();

  // Deck comparison context
  const { isSelected, toggleDeckSelection, canSelectMore } = useDeckCompare();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('community');
  // Selected deck folder (folder id, 'none' for decks in no folder, undefined for all)
  const [folderId, setFolderId] = useState<string | undefined>(undefined);

  // Decks / lists filter (undefined = the tab default)
  const [kindChoice, setKindChoice] = useState<DeckKindFilter | undefined>(undefined);
  const kindFilter: DeckKindFilter = activeTab === 'official' ? 'DECK' : kindChoice ?? defaultKindForTab(activeTab);
  const apiKind = toApiKind(kindFilter);

  // Folders belong to one tab: switching tab clears the selection
  const changeTab = (tab: TabType) => {
    setActiveTab(tab);
    setFolderId(undefined);
  };
  const [sortOption, setSortOption] = useState<SortOption>('default');
  const [deckFilters, setDeckFilters] = useState<DeckFiltersType>({
    format: undefined,
    colors: [],
    tags: [],
    liked: false,
    collectionMin: 0,
    cardSearch: [],
  });

  // Sync filters from URL (on mount and when URL changes externally)
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);
    setActiveTab(urlFilters.tab);
    setFolderId(urlFilters.folder);
    setKindChoice(urlFilters.kind);
    setSortOption(urlFilters.sort);
    setDeckFilters({
      format: urlFilters.format,
      colors: urlFilters.colors,
      tags: urlFilters.tags,
      liked: urlFilters.liked,
      collectionMin: urlFilters.collectionMin,
      cardSearch: urlFilters.cardSearch,
    });
    if (!isInitialized) {
      setIsInitialized(true);
    }

    // Check for create query param to open modal
    if (searchParams.get('create') === 'true') {
      setIsCreateModalOpen(true);
      // Remove the create param from URL
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('create');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]); // Re-run when URL changes

  // Update URL when filters change (avoid loop by comparing with current URL)
  useEffect(() => {
    if (isInitialized) {
      const newParams = filtersToSearchParams(
        activeTab,
        deckFilters.format,
        deckFilters.colors,
        deckFilters.tags,
        deckFilters.liked,
        deckFilters.collectionMin,
        sortOption,
        deckFilters.cardSearch,
        folderId,
        kindChoice
      );
      // Only update if different from current URL (use window.location.search to avoid dependency loop)
      const currentParams = new URLSearchParams(window.location.search);
      if (newParams.toString() !== currentParams.toString()) {
        setSearchParams(newParams, { replace: true });
      }
    }
  }, [activeTab, deckFilters, sortOption, folderId, kindChoice, isInitialized, setSearchParams]);

  // Ref for infinite scroll observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Build query parameters based on filters
  // Sort colors to match canonical order for exact matching
  const sortedColorFilters = deckFilters.colors.length > 0 && deckFilters.colors.length < LORCANA_COLORS.length
    ? [...deckFilters.colors].sort((a, b) => LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) - LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number]))
    : undefined;

  // Parse sort option into sortBy and sortOrder (only if not default)
  const [sortBy, sortOrder] = sortOption === 'default'
    ? [undefined, undefined]
    : sortOption.split('_') as ['createdAt' | 'updatedAt' | 'likes', 'asc' | 'desc'];

  const queryParams = {
    format: deckFilters.format,
    colors: sortedColorFilters,
    archetypes: deckFilters.tags.length > 0 ? deckFilters.tags : undefined,
    showOnlyLiked: activeTab === 'community' && deckFilters.liked ? true : undefined,
    showOnlyOfficial: activeTab === 'official' ? true : activeTab === 'community' ? false : undefined,
    cardSearch: deckFilters.cardSearch.length > 0 ? deckFilters.cardSearch : undefined,
    folderId: activeTab === 'myDecks' ? folderId : undefined,
    kind: apiKind,
    language,
    limit: 20,
  };

  // Fetch decks with pagination
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery<DecksListResponse, Error, { pages: DecksListResponse[]; pageParams: number[] }>({
    queryKey: ['decks', activeTab, queryParams, sortOption],
    queryFn: async ({ pageParam }): Promise<DecksListResponse> => {
      const offset = pageParam as number;
      if (activeTab === 'community') {
        // Community decks: pass sort params (returns DeckSummary)
        return deckService.getPublicDecks({ ...queryParams, offset, sortBy, sortOrder });
      } else if (activeTab === 'official') {
        // Official decks: no custom sort (returns DeckSummary)
        return deckService.getPublicDecks({ ...queryParams, offset });
      } else {
        // Only fetch user decks if authenticated (returns DeckWithCards)
        if (!user) {
          return { decks: [], total: 0, hasMore: false };
        }
        return deckService.getAllDecks({ ...queryParams, offset, sortBy, sortOrder });
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.reduce((acc, page) => acc + page.decks.length, 0);
    },
    enabled: activeTab === 'community' || activeTab === 'official' || !!user,
    initialPageParam: 0,
  });

  // Fetch user teams for teamDecks tab (to check if user has teams)
  const { data: userTeams } = useQuery({
    queryKey: ['userTeams'],
    queryFn: () => teamService.getUserTeams(),
    enabled: !!user,
  });

  // Check if user has teams
  const hasTeams = useMemo(() => {
    if (!userTeams) return false;
    return userTeams.memberTeams.length > 0 || !!userTeams.createdTeam;
  }, [userTeams]);

  // Get user's team ID (prioritize created team, then first member team)
  const userTeamId = useMemo(() => {
    if (!userTeams) return undefined;
    return userTeams.createdTeam?.id || userTeams.memberTeams[0]?.id;
  }, [userTeams]);

  // Team folders are managed by MODERATOR+ members
  const canManageTeamFolders = useMemo(() => {
    if (!userTeams || !user || !userTeamId) return false;
    if (userTeams.createdTeam?.id === userTeamId) return true;
    const myRole = userTeams.memberTeams.find((tm) => tm.id === userTeamId)?.myRole;
    return hasMinimumRole(myRole, TeamMemberRole.MODERATOR);
  }, [userTeams, user, userTeamId]);

  const teamFolderScope: DeckFolderScope | undefined = userTeamId ? { type: 'team', teamId: userTeamId } : undefined;

  // Build query params for team decks
  const teamDecksQueryParams = {
    format: deckFilters.format,
    colors: sortedColorFilters,
    archetypes: deckFilters.tags.length > 0 ? deckFilters.tags : undefined,
    cardSearch: deckFilters.cardSearch.length > 0 ? deckFilters.cardSearch : undefined,
    folderId: activeTab === 'teamDecks' ? folderId : undefined,
    kind: apiKind,
    language,
    limit: 20,
  };

  // Fetch team decks with pagination (infinite scroll)
  const {
    data: teamDecksData,
    fetchNextPage: fetchNextTeamDecksPage,
    hasNextPage: hasNextTeamDecksPage,
    isFetchingNextPage: isFetchingNextTeamDecksPage,
    isLoading: isLoadingTeamDecks,
  } = useInfiniteQuery<TeamDecksSummaryResponse, Error, { pages: TeamDecksSummaryResponse[]; pageParams: number[] }>({
    queryKey: ['teamDecksForUser', teamDecksQueryParams, sortOption],
    queryFn: async ({ pageParam }): Promise<TeamDecksSummaryResponse> => {
      const offset = pageParam as number;
      return deckService.getTeamDecksForUser({
        ...teamDecksQueryParams,
        offset,
        sortBy,
        sortOrder,
      });
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.reduce((acc, page) => acc + page.decks.length, 0);
    },
    enabled: activeTab === 'teamDecks' && !!user && hasTeams,
    initialPageParam: 0,
  });

  // Fetch following creators decks with pagination (infinite scroll)
  const followingDecksQueryParams = {
    format: deckFilters.format,
    colors: sortedColorFilters,
    archetypes: deckFilters.tags.length > 0 ? deckFilters.tags : undefined,
    cardSearch: deckFilters.cardSearch.length > 0 ? JSON.stringify(deckFilters.cardSearch) : undefined,
    kind: apiKind,
    language,
    limit: 20,
  };

  const {
    data: followingDecksData,
    fetchNextPage: fetchNextFollowingPage,
    hasNextPage: hasNextFollowingPage,
    isFetchingNextPage: isFetchingNextFollowingPage,
    isLoading: isLoadingFollowingDecks,
  } = useInfiniteQuery<{ decks: any[]; total: number; hasMore: boolean }, Error, { pages: { decks: any[]; total: number; hasMore: boolean }[]; pageParams: number[] }>({
    queryKey: ['followingDecks', followingDecksQueryParams, sortOption],
    queryFn: async ({ pageParam }) => {
      const offset = pageParam as number;
      return creatorService.getFollowingDecks({
        ...followingDecksQueryParams,
        offset,
        sortBy,
        sortOrder,
      });
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.reduce((acc, page) => acc + page.decks.length, 0);
    },
    enabled: activeTab === 'following' && !!user,
    initialPageParam: 0,
  });

  // Flatten all pages into a single array
  const allDecks = (data?.pages.flatMap((page: any) => page.decks) ?? []) as (DeckSummary | DeckWithCards)[];
  const allTeamDecks = (teamDecksData?.pages.flatMap((page: any) => page.decks) ?? []) as DeckSummary[];
  const allFollowingDecks = (followingDecksData?.pages.flatMap((page: any) => page.decks) ?? []) as DeckSummary[];

  // Filter by collection percentage (frontend only) - threshold minimum
  const decks: (DeckSummary | DeckWithCards)[] = activeTab === 'teamDecks'
    ? allTeamDecks
    : activeTab === 'following'
    ? allFollowingDecks
    : user && deckFilters.collectionMin > 0
      ? allDecks.filter(deck => {
          if (deck.collectionPercentage === undefined) return true; // Show decks without collection data
          return deck.collectionPercentage >= deckFilters.collectionMin;
        })
      : allDecks;

  // Reset all filters
  const handleResetFilters = () => {
    setDeckFilters({
      format: undefined,
      colors: [],
      tags: [],
      liked: false,
      collectionMin: 0,
      cardSearch: [],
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

  // Delete all decks
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const deleteAllMutation = useMutation({
    mutationFn: () => deckService.deleteAllMyDecks(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      showToast(t.decks.allDecksDeleted, 'success');
      setShowDeleteAllConfirm(false);
      setDeleteConfirmText('');
    },
  });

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

  const handleExportAllDecks = async () => {
    // Export is only for "My Decks"
    if (!allDecks || allDecks.length === 0 || isExporting) return;

    setIsExporting(true);
    try {
      // Fetch full deck data for each deck (allDecks only has DeckSummary without deckCards)
      const fullDecks = await Promise.all(
        allDecks.map(deck => deckService.getDeckById(deck.id))
      );

      const jsonContent = exportDecksAsJSON(fullDecks, language);
      const filename = `my_lorcahub_decks_${new Date().toISOString().split('T')[0]}.json`;
      downloadJSON(jsonContent, filename);
    } catch (error) {
      console.error('Failed to export decks:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Infinite scroll: observe the loadMoreRef element
  useEffect(() => {
    // Determine which pagination to use based on active tab
    const isTeamTab = activeTab === 'teamDecks';
    const isFollowingTab = activeTab === 'following';
    const currentHasNextPage = isFollowingTab ? hasNextFollowingPage : isTeamTab ? hasNextTeamDecksPage : hasNextPage;
    const currentIsFetching = isFollowingTab ? isFetchingNextFollowingPage : isTeamTab ? isFetchingNextTeamDecksPage : isFetchingNextPage;
    const currentFetchNext = isFollowingTab ? fetchNextFollowingPage : isTeamTab ? fetchNextTeamDecksPage : fetchNextPage;

    if (!loadMoreRef.current || !currentHasNextPage || currentIsFetching) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          currentFetchNext();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [activeTab, hasNextPage, isFetchingNextPage, fetchNextPage, hasNextTeamDecksPage, isFetchingNextTeamDecksPage, fetchNextTeamDecksPage, hasNextFollowingPage, isFetchingNextFollowingPage, fetchNextFollowingPage]);

  return (
    <div className="min-h-screen page-bg flex flex-col">
      <SEO
        title={t.seo.decks.title}
        description={t.seo.decks.description}
        path="/decks"
        keywords={t.seo.decks.keywords}
      />
      <Header />

      <div className={`min-h-screen container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
          <PageTitle icon={Layers} title={t.decks.title} />
          <div className="flex flex-wrap gap-3">
            {/* Export all decks button - only visible in "My Decks" tab */}
            {activeTab === 'myDecks' && user && decks && decks.length > 0 && (
              <button
                onClick={handleExportAllDecks}
                disabled={isExporting}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white text-sm rounded-lg font-medium transition-all transform hover:scale-105 shadow-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isExporting ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                )}
                <span className="md:hidden">{isExporting ? '...' : t.decks.export}</span>
                <span className="hidden md:inline">{isExporting ? t.decks.exporting || 'Exporting...' : t.decks.exportAllDecks}</span>
              </button>
            )}
            <button
              onClick={handleCreateDeckClick}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-sm rounded-lg font-medium transition-all transform hover:scale-105 shadow-lg"
            >
              + {kindFilter === 'LIST' ? t.decks.lists.createList : t.decks.createDeck}
            </button>
          </div>
        </div>

        {/* Tabs - Desktop only */}
        {!isMobile && (
          <div className="mb-6">
            <div className="flex bg-gray-700 rounded-lg p-1 w-full md:inline-flex md:w-auto">
              <button
                onClick={() => changeTab('community')}
                className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'community'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Globe className="w-5 h-5" />
                <span className="hidden md:inline lg:hidden">{t.decks.communityShort}</span>
                <span className="hidden lg:inline">{t.decks.communityDecks}</span>
              </button>
              <button
                onClick={() => changeTab('official')}
                className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'official'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Crown className="w-5 h-5" />
                <span className="hidden md:inline lg:hidden">{t.decks.officialShort}</span>
                <span className="hidden lg:inline">{t.decks.officialDecks}</span>
              </button>
              <button
                onClick={() => changeTab('myDecks')}
                className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'myDecks'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <FolderOpen className="w-5 h-5" />
                <span className="hidden md:inline">{t.decks.myDecks}</span>
              </button>
              <button
                onClick={() => changeTab('teamDecks')}
                className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'teamDecks'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <UsersRound className="w-5 h-5" />
                <span className="hidden md:inline lg:hidden">{t.decks.teamDecksShort}</span>
                <span className="hidden lg:inline">{t.decks.teamDecksTab}</span>
              </button>
              <button
                onClick={() => changeTab('following')}
                className={`flex-1 md:flex-none px-3 py-2 rounded-md font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'following'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Star className="w-5 h-5" />
                <span className="hidden md:inline lg:hidden">{t.decks.followingDecksShort}</span>
                <span className="hidden lg:inline">{t.decks.followingDecks}</span>
              </button>
            </div>
          </div>
        )}

        {/* Filters - Desktop only */}
        {!isMobile && (
          <div className="mb-6">
            <DeckFilters
              filters={deckFilters}
              onChange={setDeckFilters}
              onReset={handleResetFilters}
              showLikedFilter={activeTab === 'community' && !!user}
              showCollectionFilter={!!user}
              sortOption={sortOption}
              onSortChange={setSortOption}
              showSortFilter={activeTab !== 'official'}
              kind={activeTab === 'official' ? undefined : kindFilter}
              onKindChange={setKindChoice}
            />
          </div>
        )}

        {/* Deck folders */}
        {user && activeTab === 'myDecks' && (
          <DeckFolderBar
            scope={{ type: 'user' }}
            selectedFolderId={folderId}
            onSelect={setFolderId}
            canManage
            showNoFolder
          />
        )}
        {user && activeTab === 'teamDecks' && teamFolderScope && (
          <DeckFolderBar
            scope={teamFolderScope}
            selectedFolderId={folderId}
            onSelect={setFolderId}
            canManage={canManageTeamFolders}
          />
        )}

        {/* Deck list */}
        {(activeTab === 'following' ? isLoadingFollowingDecks : activeTab === 'teamDecks' ? isLoadingTeamDecks : isLoading) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 min-[2560px]:grid-cols-5 gap-6">
            {[...Array(20)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl p-4 border-2 border-gray-700 animate-pulse h-[185px]">
                {/* Colors + actions */}
                <div className="flex justify-between items-center mb-4">
                  <div className="flex gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-gray-600" />
                    <div className="w-6 h-6 rounded-full bg-gray-600" />
                  </div>
                  <div className="w-8 h-8 rounded bg-gray-700" />
                </div>
                {/* Title */}
                <div className="h-5 bg-gray-600 rounded w-3/4 mb-1" />
                {/* Creator + date */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-3 bg-gray-700 rounded w-1/4" />
                  <div className="h-3 bg-gray-700 rounded w-1/5" />
                </div>
                {/* Separator */}
                <div className="border-t border-gray-700/50 my-3" />
                {/* Stats */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-4 bg-gray-700 rounded w-10" />
                    <div className="h-4 bg-gray-700 rounded w-10" />
                  </div>
                  <div className="h-4 bg-gray-700 rounded w-8" />
                </div>
              </div>
            ))}
          </div>
        ) : decks && decks.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 min-[2560px]:grid-cols-5 gap-6">
              {decks.map((deck) => (
                <DeckCard
                  key={deck.id}
                  deck={deck}
                  onDelete={activeTab === 'myDecks' && user && ('userId' in deck ? deck.userId === user.id : deck.user?.id === user.id) ? handleDeleteDeck : undefined}
                  showCreator={activeTab === 'community' || activeTab === 'official' || activeTab === 'teamDecks' || activeTab === 'following'}
                  isSelected={isSelected(deck.id)}
                  onToggleSelect={toggleDeckSelection}
                  canSelectMore={canSelectMore()}
                  userTeamId={activeTab === 'myDecks' ? userTeamId : undefined}
                  folderScope={
                    activeTab === 'myDecks' && user && ('userId' in deck ? deck.userId === user.id : deck.user?.id === user.id)
                      ? { type: 'user' }
                      : activeTab === 'teamDecks' && canManageTeamFolders
                      ? teamFolderScope
                      : undefined
                  }
                />
              ))}
            </div>

            {/* Infinite scroll trigger */}
            {((activeTab === 'following' && hasNextFollowingPage) || (activeTab === 'teamDecks' && hasNextTeamDecksPage) || (activeTab !== 'teamDecks' && activeTab !== 'following' && hasNextPage)) && (
              <div ref={loadMoreRef} className="flex justify-center py-8">
                {(activeTab === 'following' ? isFetchingNextFollowingPage : activeTab === 'teamDecks' ? isFetchingNextTeamDecksPage : isFetchingNextPage) && (
                  <LoadingSpinner size="md" />
                )}
              </div>
            )}

            {/* Delete all decks link - only in My Decks tab */}
            {activeTab === 'myDecks' && user && (
              <div className="flex justify-center pt-4 pb-2">
                <button
                  onClick={() => setShowDeleteAllConfirm(true)}
                  className="text-xs text-gray-600 hover:text-red-500 transition"
                >
                  {t.decks.deleteAllMyDecks}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            {/* Selected folder holds no deck (with the current filters) */}
            {user && folderId && (activeTab === 'myDecks' || activeTab === 'teamDecks') ? (
              <div className="text-gray-400 text-xl mb-4">{t.decks.folders.emptyFolder}</div>
            ) : /* Show login prompt if not authenticated and in "My Decks" tab */
            !user && activeTab === 'myDecks' ? (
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
            ) : activeTab === 'following' ? (
              !user ? (
                <div className="max-w-md mx-auto">
                  <div className="text-gray-400 text-xl mb-4">{t.decks.loginToViewFollowingDecks}</div>
                  <p className="text-gray-500 mb-8">{t.decks.loginToViewFollowingDecksMessage}</p>
                  <div className="flex gap-4 justify-center">
                    <a
                      href="/login"
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                    >
                      {t.decks.loginButton}
                    </a>
                  </div>
                </div>
              ) : (
                <div className="max-w-md mx-auto">
                  <div className="text-gray-400 text-xl mb-4">{t.decks.noFollowingDecks}</div>
                  <p className="text-gray-500 mb-8">{t.decks.noFollowingDecksMessage}</p>
                  <div className="flex gap-4 justify-center">
                    <a
                      href="/creators"
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                    >
                      {t.nav.creators}
                    </a>
                  </div>
                </div>
              )
            ) : activeTab === 'teamDecks' ? (
              !user ? (
                <div className="max-w-md mx-auto">
                  <div className="text-gray-400 text-xl mb-4">{t.decks.loginToViewTeamDecks}</div>
                  <p className="text-gray-500 mb-8">{t.decks.loginToViewTeamDecksMessage}</p>
                  <div className="flex gap-4 justify-center">
                    <a
                      href="/login"
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                    >
                      {t.decks.loginButton}
                    </a>
                  </div>
                </div>
              ) : !hasTeams ? (
                <div className="max-w-md mx-auto">
                  <div className="text-gray-400 text-xl mb-4">{t.decks.noTeamYet}</div>
                  <p className="text-gray-500 mb-8">{t.decks.noTeamYetMessage}</p>
                  <div className="flex gap-4 justify-center">
                    <a
                      href="/teams"
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                    >
                      {t.nav.teams}
                    </a>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-gray-400 text-xl mb-4">{t.decks.noTeamDecks}</div>
                </div>
              )
            ) : (
              <div>
                <p className="text-gray-400 text-xl mb-8">{kindFilter === 'LIST' ? t.decks.lists.noListYet : t.decks.createFirst}</p>
                {user && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
                  >
                    {kindFilter === 'LIST' ? t.decks.lists.createList : t.decks.createDeck}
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
        initialKind={kindFilter === 'LIST' ? 'LIST' : 'DECK'}
      />

      {/* Delete all decks confirmation dialog */}
      <ConfirmDialog
        isOpen={showDeleteAllConfirm}
        onClose={() => { setShowDeleteAllConfirm(false); setDeleteConfirmText(''); }}
        onConfirm={() => deleteAllMutation.mutate()}
        title={t.decks.deleteAllMyDecks}
        message={t.decks.confirmDeleteAll}
        confirmLabel={t.decks.deleteAllMyDecks}
        variant="danger"
        confirmDisabled={deleteConfirmText !== t.decks.confirmDeleteAllWord}
      >
        <div>
          <label className="block text-sm text-gray-400 mb-2">
            {t.decks.confirmDeleteAllInstruction}
          </label>
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
            placeholder={t.decks.confirmDeleteAllWord}
          />
        </div>
      </ConfirmDialog>

      {/* Floating compare button */}
      <FloatingCompareButton />

      {/* Mobile bottom bar and filter sheet */}
      {isMobile && (
        <>
          <MobileDecksBar
            activeTab={activeTab}
            onTabChange={changeTab}
            activeFiltersCount={countAllActiveDeckFilters(
              deckFilters,
              activeTab === 'community' && !!user,
              !!user
            ) + (kindFilter !== defaultKindForTab(activeTab) ? 1 : 0)}
            onFilterClick={() => setIsFilterOpen((prev) => !prev)}
            isFilterOpen={isFilterOpen}
            onReset={handleResetFilters}
          />
          <BottomSheet
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            title={t.collection?.filters || 'Filtres'}
            contentClassName="pb-24"
          >
            <DeckFiltersContent
              filters={deckFilters}
              onChange={setDeckFilters}
              showLikedFilter={activeTab === 'community' && !!user}
              showCollectionFilter={!!user}
              sortOption={sortOption}
              onSortChange={setSortOption}
              showSortFilter={activeTab !== 'official'}
              kind={activeTab === 'official' ? undefined : kindFilter}
              onKindChange={setKindChoice}
            />
          </BottomSheet>
        </>
      )}

      <Footer />

      {/* Spacer for fixed bottom bar on mobile */}
      {isMobile && <div className="h-16" />}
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

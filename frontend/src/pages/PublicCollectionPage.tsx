import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CollectionFilters as CollectionFiltersComponent } from '@/components/collection/CollectionFilters';
import { MobileFilterBar } from '@/components/collection/MobileFilterBar';
import { SetCollectionBlock } from '@/components/collection/SetCollectionBlock';
import { ExportCollectionModal } from '@/components/collection/ExportCollectionModal';
import { CollectionProgressBar } from '@/components/collection/CollectionProgressBar';
import { collectionService } from '@/services/collectionService';
import { userService } from '@/services/userService';
import { CollectionFilters } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { countActiveCollectionFilters } from '@/utils/collectionFiltersUtils';
import specialIcon from '@/assets/icons/rarity/promo.webp';

const DEFAULT_FILTERS: CollectionFilters = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

export function PublicCollectionPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t, cardLanguage } = useLanguage();
  const [filters, setFilters] = useState<CollectionFilters>(DEFAULT_FILTERS);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const isMobile = useIsMobileDevice();
  const activeFiltersCount = countActiveCollectionFilters(filters);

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

  // Fetch public collection stats
  const { data: stats, isLoading, isError, error } = useQuery({
    queryKey: ['publicCollectionStats', userId, filters, cardLanguage],
    queryFn: () => {
      if (!userId) throw new Error('User ID is required');
      return collectionService.getPublicCollectionStats(userId, filters, cardLanguage);
    },
    staleTime: 30000, // 30 seconds
    enabled: !!userId,
    retry: false, // Don't retry if collection is not public
  });

  // Fetch public special cards stats
  const { data: specialCards } = useQuery({
    queryKey: ['publicSpecialCards', userId, cardLanguage],
    queryFn: () => {
      if (!userId) throw new Error('User ID is required');
      return collectionService.getPublicSpecialCards(userId, cardLanguage);
    },
    staleTime: 30000, // 30 seconds
    enabled: !!userId,
    retry: false,
  });

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  // Check if error is because collection is not public
  const isNotPublicError = error &&
    (error as any)?.response?.status === 403 &&
    (error as any)?.response?.data?.error === 'Collection is not public';

  // Redirect to error page if collection is not public or not found
  if (isError && isNotPublicError) {
    navigate('/collection/not-found', { replace: true });
    return null;
  }

  // Calculate overall stats
  const totalOwned = stats?.reduce(
    (acc, set) => acc + set.standardOwned + set.specialOwned,
    0
  ) || 0;

  const totalCards = stats?.reduce(
    (acc, set) => acc + set.standardTotal + set.specialTotal,
    0
  ) || 0;

  const overallPercentage = totalCards > 0 ? Math.round((totalOwned / totalCards) * 100) : 0;

  // Calculate special cards stats
  const specialCardsTotal = specialCards?.reduce((acc, section) => acc + section.cards.length, 0) || 0;
  const specialCardsOwned = specialCards?.reduce(
    (acc, section) => acc + section.cards.filter(card => card.quantity > 0 || card.foilQuantity > 0).length,
    0
  ) || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className={`container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Public Collection Badge */}
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 bg-purple-600 bg-opacity-30 border border-purple-500 rounded-lg text-purple-200 text-sm font-semibold">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {userProfile?.displayName ? (
              <>
                {t.collection?.publicViewOf || 'Public Collection of'}
                {' '}
                <Link to={`/profile/${userId}`} className="inline-flex items-center gap-1.5 hover:underline">
                  {userProfile.avatar ? (
                    <img src={userProfile.avatar} alt="" className="w-5 h-5 rounded-full" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-purple-600 flex items-center justify-center text-xs text-white">
                      {userProfile.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  {userProfile.displayName}
                </Link>
                {' '}({t.collection?.readOnly || 'Read-Only'})
              </>
            ) : (t.collection?.publicView || 'Public Collection (Read-Only)')}
          </span>
        </div>

        {/* Title and Overall Stats */}
        <div className="mb-8">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600">
                {t.collection?.publicTitle || 'Public Collection'}
              </h1>
            </div>

            {/* Stats and Actions */}
            <div className="flex items-start gap-6">
              {/* Export button */}
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t.collection?.exportButton || 'Export'}
              </button>

              {/* Overall stats */}
              <div className="text-right">
                <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                  {overallPercentage}%
                </div>
                <p className="text-gray-400 text-sm">
                  {totalOwned} / {totalCards} {t.collection?.cards || 'cards'}
                </p>
              </div>
            </div>
          </div>
          <p className="text-xl text-gray-400">
            {t.collection?.publicSubtitle || 'View this user\'s collection progress'}
          </p>
        </div>

        {/* Filters - Desktop only */}
        {!isMobile && (
          <div className="mb-6">
            <CollectionFiltersComponent
              filters={filters}
              onChange={setFilters}
              onReset={handleResetFilters}
              isOpen={isFilterOpen}
              onOpenChange={setIsFilterOpen}
            />
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        )}

        {/* Error State (generic errors, not "not public") */}
        {isError && !isNotPublicError && (
          <div className="text-center py-12">
            <div className="text-red-400 text-xl mb-4">{t.cardList.error}</div>
            <button
              onClick={() => navigate('/collection')}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition"
            >
              {t.collection?.backToMyCollection || 'Back to My Collection'}
            </button>
          </div>
        )}

        {/* Collection Blocks */}
        {stats && stats.length > 0 && (
          <>
            {/* Regular Sets (non-Quest) - Only show sets with at least 1 card */}
            {stats.filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {stats
                  .filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0))
                  .sort((a, b) => b.setNumber - a.setNumber)
                  .map((setStats) => (
                    <SetCollectionBlock
                      key={setStats.setCode}
                      stats={setStats}
                      userId={userId}
                    />
                  ))}

                {/* Special Cards Category - Always last */}
                <Link
                  to={`/collection/public/${userId}/special`}
                  className="block bg-gradient-to-br from-gray-800 via-purple-900/40 to-gray-800 rounded-xl p-6 shadow-xl border border-purple-700/50 transition-all hover:scale-105 hover:border-purple-500 flex flex-col"
                >
                  {/* Logo - Rarity SPECIAL icon */}
                  <div className="flex justify-center mb-4">
                    <img
                      src={specialIcon}
                      alt="Special"
                      className="h-20 w-auto object-contain"
                    />
                  </div>

                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        {t.collection?.specialCategory || 'Spéciales'}
                      </h3>
                      <p className="text-sm text-purple-200 mt-1">
                        {t.collection?.allSpecialCards || 'Toutes les cartes spéciales'}
                      </p>
                    </div>
                  </div>

                  {/* Spacer */}
                  <div className="flex-grow"></div>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <CollectionProgressBar
                      owned={specialCardsOwned}
                      total={specialCardsTotal}
                      label={t.collection?.cards || 'Cartes'}
                      color="purple"
                    />
                  </div>
                </Link>
              </div>
            )}

            {/* Separator between regular sets and quests */}
            {stats.filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 &&
             stats.filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
              <div className="my-8">
                <hr className="border-gray-700" />
                <div className="text-center -mt-4">
                  <span className="bg-gray-900 px-4 py-2 text-gray-400 text-sm font-semibold">
                    {t.collection?.quests || 'Quests'}
                  </span>
                </div>
              </div>
            )}

            {/* Quest Sets - Only show sets with at least 1 card */}
            {stats.filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {stats
                  .filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0))
                  .sort((a, b) => b.setNumber - a.setNumber)
                  .map((setStats) => (
                    <SetCollectionBlock
                      key={setStats.setCode}
                      stats={setStats}
                      userId={userId}
                    />
                  ))}
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {stats && stats.length === 0 && (
          <div className="text-center py-16">
            <div className="text-gray-400 text-xl mb-4">
              {t.collection?.noSets || 'No chapters found'}
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="mt-12 bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-white mb-3">
            {t.collection?.helpTitle || 'How does it work?'}
          </h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpMaster ||
                  'Master Set Mode: One card is needed to "validate" it'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpPlay ||
                  'Play Set Mode: 4 cards (or a custom number) are needed to "validate" it'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpStandard ||
                  'Standard cards: Common, Uncommon, Rare, Super Rare, Legendary'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpSpecial ||
                  'Special cards: Epic, Enchanted, Iconic, Special (includes foil versions)'}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Mobile Filter Bar */}
      {isMobile && (
        <>
          <MobileFilterBar
            searchQuery={filters.query || ''}
            onSearchChange={(query) => setFilters({ ...filters, query: query || undefined })}
            activeFiltersCount={activeFiltersCount}
            onFilterClick={() => setIsFilterOpen(true)}
          />
          <CollectionFiltersComponent
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
            isMobile={true}
            isOpen={isFilterOpen}
            onOpenChange={setIsFilterOpen}
          />
        </>
      )}

      {/* Export Collection Modal */}
      <ExportCollectionModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        userId={userId}
        userDisplayName={userProfile?.displayName}
        filters={filters}
      />

      <Footer />
    </div>
  );
}

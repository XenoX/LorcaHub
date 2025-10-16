import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/Header';
import { CollectionFilters as CollectionFiltersComponent } from '@/components/collection/CollectionFilters';
import { SetCollectionBlock } from '@/components/collection/SetCollectionBlock';
import { collectionService } from '@/services/collectionService';
import { CollectionFilters } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';

const DEFAULT_FILTERS: CollectionFilters = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

export function CollectionPage() {
  const { t, language } = useLanguage();
  const [filters, setFilters] = useState<CollectionFilters>(DEFAULT_FILTERS);

  // Fetch collection stats
  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: ['collectionStats', filters, language],
    queryFn: () => collectionService.getCollectionStats(filters, language),
    staleTime: 30000, // 30 seconds
  });

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header />

      <div className="container mx-auto px-0 py-8">
        {/* Title and Overall Stats */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600">
              {t.collection?.title || 'Ma Collection'}
            </h1>
            <div className="text-right">
              <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                {overallPercentage}%
              </div>
              <p className="text-gray-400 text-sm">
                {totalOwned}/{totalCards} {t.collection?.cards || 'cartes'}
              </p>
            </div>
          </div>
          <p className="text-xl text-gray-400">
            {t.collection?.subtitle || 'Suivez votre progression à travers tous les chapitres'}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <CollectionFiltersComponent
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
          />
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center text-white py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
            <p className="mt-4">{t.cardList.loading}</p>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="text-center py-12">
            <div className="text-red-400 text-xl mb-4">{t.cardList.error}</div>
            <button
              onClick={() => refetch()}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition"
            >
              {t.cardList.refresh}
            </button>
          </div>
        )}

        {/* Collection Blocks */}
        {stats && stats.length > 0 && (
          <>
            {/* Regular Sets (non-Quest) */}
            {stats.filter(s => !s.setCode.startsWith('Q')).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {stats
                  .filter(s => !s.setCode.startsWith('Q'))
                  .map((setStats) => (
                    <SetCollectionBlock
                      key={setStats.setCode}
                      stats={setStats}
                      foilMode={filters.foilMode}
                    />
                  ))}
              </div>
            )}

            {/* Separator between regular sets and quests */}
            {stats.filter(s => !s.setCode.startsWith('Q')).length > 0 &&
             stats.filter(s => s.setCode.startsWith('Q')).length > 0 && (
              <div className="my-8">
                <hr className="border-gray-700" />
                <div className="text-center -mt-4">
                  <span className="bg-gray-900 px-4 py-2 text-gray-400 text-sm font-semibold">
                    {t.collection?.quests || 'Quêtes'}
                  </span>
                </div>
              </div>
            )}

            {/* Quest Sets */}
            {stats.filter(s => s.setCode.startsWith('Q')).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {stats
                  .filter(s => s.setCode.startsWith('Q'))
                  .map((setStats) => (
                    <SetCollectionBlock
                      key={setStats.setCode}
                      stats={setStats}
                      foilMode={filters.foilMode}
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
              {t.collection?.noSets || 'Aucun chapitre trouvé'}
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="mt-12 bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-white mb-3">
            {t.collection?.helpTitle || 'Comment ça marche ?'}
          </h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpMaster ||
                  'Mode Master Set : Vous avez besoin d\'une seule carte pour la "valider"'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpPlay ||
                  'Mode Play Set : Vous avez besoin de 4 cartes (ou un nombre personnalisé) pour la "valider"'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpStandard ||
                  'Cartes standard : Common, Uncommon, Rare, Super Rare, Legendary'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                {t.collection?.helpSpecial ||
                  'Cartes spéciales : Epic, Enchanted, Iconic, Special (inclut les versions foil)'}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SEO } from '@/components/common/SEO';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useLanguage } from '@/i18n/LanguageContext';
import { statisticsService, type StatisticsFormat, type DateRange, type StatisticsSummary, type StatisticsRefData } from '@/services/statisticsService';
import { StatisticsFilters } from '@/components/statistics/StatisticsFilters';
import { BiColorPopularityChart } from '@/components/statistics/BiColorPopularityChart';
import { CardStatsByColorPanel } from '@/components/statistics/CardStatsByColorPanel';
import { ArchetypesByColorChart } from '@/components/statistics/ArchetypesByColorChart';
import { WinRatesTable } from '@/components/statistics/WinRatesTable';
import { DeckTrendsChart } from '@/components/statistics/DeckTrendsChart';
import { ArchetypeTrendsChart } from '@/components/statistics/ArchetypeTrendsChart';
import { MatchupMatrixChart } from '@/components/statistics/MatchupMatrixChart';
import { CostCurveChart } from '@/components/statistics/CostCurveChart';
import { QuickStatsBar } from '@/components/statistics/QuickStatsBar';
import { SectionDivider } from '@/components/statistics/SectionDivider';
import { BarChart3, RefreshCw } from 'lucide-react';

export function StatisticsPage() {
  const { t } = useLanguage();
  const [format, setFormat] = useState<StatisticsFormat>('ALL');
  const [dateRange, setDateRange] = useState<DateRange>('3_MONTHS');

  const {
    data: statistics,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['statistics', format, dateRange],
    queryFn: () => statisticsService.getSummary(format, dateRange),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch refdata for translations (cached separately, doesn't change often)
  const { data: refData } = useQuery({
    queryKey: ['statistics-refdata'],
    queryFn: () => statisticsService.getRefData(),
    staleTime: 60 * 60 * 1000, // 1 hour
  });

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO
        title={t.statistics.seoTitle}
        description={t.statistics.seoDescription}
        path="/statistics"
      />
      <Header />

      <main className="flex-1 container mx-auto py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <BarChart3 className="text-amber-400" size={32} />
            <h1 className="text-3xl font-bold text-white">{t.statistics.title}</h1>
          </div>
          <p className="text-gray-400">{t.statistics.subtitle}</p>
        </div>

        {/* Filters */}
        <StatisticsFilters
          format={format}
          onFormatChange={setFormat}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-16">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-gray-400">{t.statistics.loading}</p>
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div className="text-center py-16">
            <BarChart3 size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 text-lg mb-4">{t.statistics.errorLoading}</p>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 mx-auto px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
            >
              <RefreshCw size={16} />
              {t.statistics.tryAgain}
            </button>
          </div>
        )}

        {/* Statistics content */}
        {statistics && !isLoading && (
          <StatisticsContent statistics={statistics} refData={refData} />
        )}
      </main>

      <Footer />
    </div>
  );
}

interface StatisticsContentProps {
  statistics: StatisticsSummary;
  refData?: StatisticsRefData;
}

function StatisticsContent({ statistics, refData }: StatisticsContentProps) {
  const { t } = useLanguage();

  // Calculate quick stats from the data
  const quickStats = useMemo(() => {
    const totalDecks = statistics.biColorPopularity.reduce((sum, item) => sum + item.count, 0);
    const totalMatches = statistics.winRates.reduce((sum, item) => sum + item.totalMatches, 0);
    return { totalDecks, totalMatches };
  }, [statistics]);

  return (
    <div className="space-y-6">
      {/* Quick Stats Bar */}
      <QuickStatsBar
        totalDecks={quickStats.totalDecks}
        totalMatches={quickStats.totalMatches}
      />

      {/* ===== SECTION 1: DECKS ===== */}
      <SectionDivider label={t.statistics.decksSection} />

      {/* Bi-color popularity + Archetypes by color */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="w-full xl:w-1/2">
          <BiColorPopularityChart data={statistics.biColorPopularity} />
        </div>
        <div className="w-full xl:w-1/2">
          <ArchetypesByColorChart data={statistics.archetypesByColor} />
        </div>
      </div>

      {/* Trends row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DeckTrendsChart data={statistics.deckTrends} />
        <ArchetypeTrendsChart data={statistics.archetypeTrends} />
      </div>

      {/* ===== SECTION 2: MATCHES ===== */}
      <SectionDivider label={t.statistics.matchesSection} />

      {/* WinRates + Matchup matrix */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="w-full xl:w-auto xl:flex-shrink-0">
          <MatchupMatrixChart data={statistics.matchupMatrix} />
        </div>
        <div className="w-full xl:flex-1 xl:min-w-0">
          <WinRatesTable data={statistics.winRates} />
        </div>
      </div>

      {/* ===== SECTION 3: CARDS ===== */}
      <SectionDivider label={t.statistics.cardsSection} />

      {/* Cost curve */}
      <CostCurveChart data={statistics.cardStatsByColor} />

      {/* Card stats by color */}
      <CardStatsByColorPanel data={statistics.cardStatsByColor} refData={refData} />
    </div>
  );
}

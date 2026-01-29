import { useLanguage } from '@/i18n/LanguageContext';
import type { StatisticsFormat, DateRange } from '@/services/statisticsService';

interface StatisticsFiltersProps {
  format: StatisticsFormat;
  onFormatChange: (format: StatisticsFormat) => void;
  dateRange: DateRange;
  onDateRangeChange: (dateRange: DateRange) => void;
}

export function StatisticsFilters({
  format,
  onFormatChange,
  dateRange,
  onDateRangeChange,
}: StatisticsFiltersProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col items-center gap-3 mb-6">
      {/* Format filter */}
      <div className="inline-flex rounded-lg bg-gray-800 p-1">
        {(['CORE', 'INFINITY', 'ALL'] as StatisticsFormat[]).map((f) => (
          <button
            key={f}
            onClick={() => onFormatChange(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              format === f
                ? 'bg-amber-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            {f === 'CORE' && t.statistics.formatCore}
            {f === 'INFINITY' && t.statistics.formatInfinity}
            {f === 'ALL' && t.statistics.formatAll}
          </button>
        ))}
      </div>

      {/* Date range filter */}
      <div className="inline-flex rounded-lg bg-gray-800 p-1">
        {(['3_MONTHS', 'ALL_TIME'] as DateRange[]).map((dr) => (
          <button
            key={dr}
            onClick={() => onDateRangeChange(dr)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              dateRange === dr
                ? 'bg-amber-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            {dr === '3_MONTHS' && t.statistics.last3Months}
            {dr === 'ALL_TIME' && t.statistics.allTime}
          </button>
        ))}
      </div>
    </div>
  );
}

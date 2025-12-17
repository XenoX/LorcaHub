import { Filter } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { PopularCardFormat } from '@/types/card.types';

interface MobilePopularCardsBarProps {
  format: PopularCardFormat;
  onFormatChange: (format: PopularCardFormat) => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
}

export function MobilePopularCardsBar({
  format,
  onFormatChange,
  activeFiltersCount,
  onFilterClick,
}: MobilePopularCardsBarProps) {
  const { t } = useLanguage();

  const formats: { id: PopularCardFormat; label: string }[] = [
    { id: 'CORE', label: t.popularCards.formatCore },
    { id: 'INFINITY', label: t.popularCards.formatInfinity },
    { id: 'ALL', label: t.popularCards.formatAll },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-2 py-2">
      <div className="flex gap-1">
        {/* Format buttons */}
        {formats.map((f) => (
          <button
            key={f.id}
            onClick={() => onFormatChange(f.id)}
            className={`flex-1 flex items-center justify-center py-2.5 rounded-lg font-medium transition ${
              format === f.id
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <span className="text-sm">{f.label}</span>
          </button>
        ))}

        {/* Filter button */}
        <button
          onClick={onFilterClick}
          className="relative flex items-center justify-center py-2.5 px-4 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition"
        >
          <Filter className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute top-0.5 right-1 bg-amber-500 text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

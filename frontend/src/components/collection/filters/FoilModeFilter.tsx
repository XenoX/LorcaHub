import { FoilMode } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface FoilModeFilterProps {
  value: FoilMode;
  onChange: (value: FoilMode) => void;
  className?: string;
}

export function FoilModeFilter({ value, onChange, className = '' }: FoilModeFilterProps) {
  const { t } = useLanguage();

  return (
    <div className={className}>
      <label className="sr-only">
        {t.collection?.foilMode || 'Mode Foil'}
      </label>
      <div className="flex bg-gray-700 rounded-lg p-1">
        {(['all', 'non-foil', 'foil'] as FoilMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => onChange(mode)}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${
              value === mode
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            {t.collection?.[mode] || mode}
          </button>
        ))}
      </div>
    </div>
  );
}

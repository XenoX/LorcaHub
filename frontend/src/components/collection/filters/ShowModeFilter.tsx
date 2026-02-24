import { ShowMode } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface ShowModeFilterProps {
  value: ShowMode;
  onChange: (value: ShowMode) => void;
  className?: string;
}

export function ShowModeFilter({ value, onChange, className = '' }: ShowModeFilterProps) {
  const { t } = useLanguage();

  return (
    <div className={className}>
      <label className="sr-only">
        {t.collection?.showMode || 'Affichage'}
      </label>
      <div className="flex bg-gray-700 rounded-lg p-1">
        {(['all', 'owned', 'missing'] as ShowMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => onChange(mode)}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${
              value === mode
                ? 'bg-green-600 text-white shadow-lg'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            {mode === 'all'
              ? t.collection?.all || 'Tous'
              : mode === 'owned'
              ? t.collection?.owned || 'Possédées'
              : t.collection?.missing || 'Manquantes'}
          </button>
        ))}
      </div>
    </div>
  );
}

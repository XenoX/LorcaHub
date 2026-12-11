import { Layers, ListChecks, LayoutGrid } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { DeckKindFilter } from '@/utils/deckKind';

interface DeckKindToggleProps {
  value: DeckKindFilter;
  onChange: (value: DeckKindFilter) => void;
  /** Stretch the buttons over the full width (mobile filter sheet) */
  fullWidth?: boolean;
}

export function DeckKindToggle({ value, onChange, fullWidth }: DeckKindToggleProps) {
  const { t } = useLanguage();
  const options: Array<{ value: DeckKindFilter; label: string; Icon: typeof Layers }> = [
    { value: 'ALL', label: t.decks.lists.kindAll, Icon: LayoutGrid },
    { value: 'DECK', label: t.decks.lists.kindDecks, Icon: Layers },
    { value: 'LIST', label: t.decks.lists.kindLists, Icon: ListChecks },
  ];

  return (
    <div className={`${fullWidth ? 'flex w-full' : 'inline-flex'} items-center gap-1 rounded-lg bg-gray-800 border border-gray-700 p-1`}>
      {options.map(({ value: optionValue, label, Icon }) => (
        <button
          key={optionValue}
          type="button"
          onClick={() => onChange(optionValue)}
          aria-pressed={value === optionValue}
          className={`${fullWidth ? 'flex-1 justify-center' : ''} flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            value === optionValue
              ? optionValue === 'LIST'
                ? 'bg-teal-600 text-white'
                : 'bg-purple-600 text-white'
              : 'text-gray-400 hover:text-white hover:bg-gray-700'
          }`}
        >
          <Icon className="w-4 h-4" />
          {label}
        </button>
      ))}
    </div>
  );
}

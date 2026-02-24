import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { SortOrder } from '@/types/card.types';
import type { CardSortBy } from '@/types/card.types';
import { ArrowUpDown, ChevronDown } from 'lucide-react';

interface CardDisplayOptionsDropdownProps {
  limit?: number;
  sortBy: CardSortBy;
  sortOrder: SortOrder;
  onLimitChange?: (limit: number) => void;
  onSortByChange: (sortBy: CardSortBy) => void;
  onSortOrderChange: (sortOrder: SortOrder) => void;
  showLimitOption?: boolean;
  openUpward?: boolean;
  hiddenSortOptions?: CardSortBy[];
}

// Hook to detect clicks outside an element
function useClickOutside(ref: React.RefObject<HTMLElement>, handler: () => void) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

type SortOption = {
  sortBy: CardSortBy;
  sortOrder: SortOrder;
  label: string;
};

export function CardDisplayOptionsDropdown({
  sortBy,
  sortOrder,
  onSortByChange,
  onSortOrderChange,
  openUpward = false,
  hiddenSortOptions,
}: CardDisplayOptionsDropdownProps) {
  const { t } = useLanguage();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useClickOutside(dropdownRef, () => setIsDropdownOpen(false));

  // Check if sort has been changed from default (popularity, DESC)
  const isSortActive = sortBy !== 'popularity' || sortOrder !== SortOrder.DESC;

  const allSortOptions: SortOption[] = [
    { sortBy: 'popularity', sortOrder: SortOrder.DESC, label: t.cardList?.sortByPopularity || 'Popularity' },
    { sortBy: 'set', sortOrder: SortOrder.DESC, label: t.cardList?.sortBySetDesc || 'Set (newest first)' },
    { sortBy: 'set', sortOrder: SortOrder.ASC, label: t.cardList?.sortBySetAsc || 'Set (oldest first)' },
    { sortBy: 'name', sortOrder: SortOrder.ASC, label: t.cardList?.sortByNameAsc || 'Name (A-Z)' },
    { sortBy: 'name', sortOrder: SortOrder.DESC, label: t.cardList?.sortByNameDesc || 'Name (Z-A)' },
    { sortBy: 'cost', sortOrder: SortOrder.ASC, label: t.cardList?.sortByCostAsc || 'Cost (low to high)' },
    { sortBy: 'cost', sortOrder: SortOrder.DESC, label: t.cardList?.sortByCostDesc || 'Cost (high to low)' },
    { sortBy: 'color', sortOrder: SortOrder.ASC, label: t.cardList?.sortByColorAsc || 'Color (A-Z)' },
    { sortBy: 'color', sortOrder: SortOrder.DESC, label: t.cardList?.sortByColorDesc || 'Color (Z-A)' },
    { sortBy: 'rarity', sortOrder: SortOrder.ASC, label: t.cardList?.sortByRarityAsc || 'Rarity (common first)' },
    { sortBy: 'rarity', sortOrder: SortOrder.DESC, label: t.cardList?.sortByRarityDesc || 'Rarity (rare first)' },
  ];

  const sortOptions = hiddenSortOptions
    ? allSortOptions.filter(o => !hiddenSortOptions.includes(o.sortBy))
    : allSortOptions;

  const handleOptionClick = (option: SortOption) => {
    onSortByChange(option.sortBy);
    onSortOrderChange(option.sortOrder);
    setIsDropdownOpen(false);
  };

  const isOptionSelected = (option: SortOption) => {
    return sortBy === option.sortBy && sortOrder === option.sortOrder;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className={`flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
          isDropdownOpen || isSortActive
            ? 'bg-gray-800 border border-purple-500/50 text-white'
            : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
        }`}
        title={t.cardList?.displayOptions || 'Options d\'affichage'}
      >
        <ArrowUpDown className="w-4 h-4" />
        <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
      </button>

      {isDropdownOpen && (
        <div className={`absolute w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 ${
          openUpward
            ? 'bottom-full mb-2 right-0'
            : 'top-full mt-2 right-0'
        }`}>
          {sortOptions.map((option, index) => (
            <button
              key={`${option.sortBy}-${option.sortOrder}`}
              onClick={() => handleOptionClick(option)}
              className={`
                w-full px-4 py-2.5 text-left text-sm transition-colors
                ${index === 0 ? 'rounded-t-lg' : ''}
                ${index === sortOptions.length - 1 ? 'rounded-b-lg' : ''}
                ${isOptionSelected(option)
                  ? 'bg-purple-600/20 text-purple-400'
                  : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }
              `}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

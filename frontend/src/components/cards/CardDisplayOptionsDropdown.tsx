import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { SortOrder } from '@/types/card.types';

interface CardDisplayOptionsDropdownProps {
  limit: number;
  sortBy: 'set' | 'name' | 'cost' | 'color';
  sortOrder: SortOrder;
  onLimitChange: (limit: number) => void;
  onSortByChange: (sortBy: 'set' | 'name' | 'cost' | 'color') => void;
  onSortOrderChange: (sortOrder: SortOrder) => void;
  showLimitOption?: boolean;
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

export function CardDisplayOptionsDropdown({
  limit,
  sortBy,
  sortOrder,
  onLimitChange,
  onSortByChange,
  onSortOrderChange,
  showLimitOption = true,
}: CardDisplayOptionsDropdownProps) {
  const { t } = useLanguage();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useClickOutside(dropdownRef, () => setIsDropdownOpen(false));

  const handleLimitChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onLimitChange(parseInt(event.target.value, 10));
  };

  const handleSortByChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onSortByChange(event.target.value as 'set' | 'name' | 'cost' | 'color');
  };

  const handleSortOrderToggle = () => {
    onSortOrderChange(sortOrder === SortOrder.ASC ? SortOrder.DESC : SortOrder.ASC);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 hover:bg-gray-600 hover:border-amber-500 focus:border-amber-500 focus:outline-none cursor-pointer transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        <span className="text-sm font-medium">{t.cardList.displayOptions || 'Options d\'affichage'}</span>
        <svg className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isDropdownOpen && (
        <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-50">
          <div className="p-4 space-y-4">
            {/* Cards per page */}
            {showLimitOption && (
              <div>
                <label htmlFor="cards-per-page" className="block text-gray-300 text-sm font-medium mb-2">
                  {t.cardList.cardsPerPage}
                </label>
                <select
                  id="cards-per-page"
                  value={limit}
                  onChange={handleLimitChange}
                  className="w-full bg-gray-700 text-white rounded px-3 py-2 border border-gray-600 focus:border-amber-500 focus:outline-none cursor-pointer hover:bg-gray-600 transition-colors"
                >
                  <option value={40}>40</option>
                  <option value={80}>80</option>
                  <option value={120}>120</option>
                  <option value={160}>160</option>
                </select>
              </div>
            )}

            {/* Sort by */}
            <div>
              <label htmlFor="sort-by" className="block text-gray-300 text-sm font-medium mb-2">
                {t.cardList.sortBy}
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={handleSortByChange}
                className="w-full bg-gray-700 text-white rounded px-3 py-2 border border-gray-600 focus:border-amber-500 focus:outline-none cursor-pointer hover:bg-gray-600 transition-colors"
              >
                <option value="set">{t.cardList.sortBySet}</option>
                <option value="name">{t.cardList.sortByName}</option>
                <option value="cost">{t.cardList.sortByCost}</option>
                <option value="color">{t.cardList.sortByColor}</option>
              </select>
            </div>

            {/* Sort order */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                {t.cardList.sortOrder || 'Ordre de tri'}
              </label>
              <div className="flex gap-2">
                <button
                  onClick={handleSortOrderToggle}
                  className={`flex-1 px-3 py-2 rounded border transition-colors ${
                    sortOrder === SortOrder.ASC
                      ? 'bg-amber-600 border-amber-500 text-white'
                      : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xl">↑</span>
                    <span className="text-sm">{t.cardList.ascending || 'Croissant'}</span>
                  </div>
                </button>
                <button
                  onClick={handleSortOrderToggle}
                  className={`flex-1 px-3 py-2 rounded border transition-colors ${
                    sortOrder === SortOrder.DESC
                      ? 'bg-amber-600 border-amber-500 text-white'
                      : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xl">↓</span>
                    <span className="text-sm">{t.cardList.descending || 'Décroissant'}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

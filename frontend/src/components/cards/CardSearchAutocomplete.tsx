import { useEffect, useRef, useState, useCallback } from 'react';
import { X, FileText, Zap, Tag, Film } from 'lucide-react';
import { useCardAutocomplete } from '../../hooks/useCardAutocomplete';
import { useLanguage } from '../../i18n/LanguageContext';

export type FilterType = 'name' | 'ability' | 'subtype' | 'license' | 'text';

export interface SelectedFilter {
  type: FilterType;
  value: string;
  displayLabel: string;
}

interface CardSearchAutocompleteProps {
  selectedFilters: SelectedFilter[];
  onFiltersChange: (filters: SelectedFilter[]) => void;
  language: string;
  placeholder?: string;
  autoFocus?: boolean;
  openUpward?: boolean;
  autoSubmitOnBlur?: boolean;
}

export function CardSearchAutocomplete({
  selectedFilters,
  onFiltersChange,
  language,
  placeholder,
  autoFocus,
  openUpward,
  autoSubmitOnBlur,
}: CardSearchAutocompleteProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Refs to access latest values in blur timeout callback
  const latestInputValueRef = useRef(inputValue);
  latestInputValueRef.current = inputValue;
  const latestSelectedFiltersRef = useRef(selectedFilters);
  latestSelectedFiltersRef.current = selectedFilters;
  const latestOnFiltersChangeRef = useRef(onFiltersChange);
  latestOnFiltersChangeRef.current = onFiltersChange;

  const { data: suggestions, isLoading } = useCardAutocomplete(debouncedQuery, language);

  // Debounce input
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(inputValue);
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [inputValue]);

  // Show suggestions when we have results
  useEffect(() => {
    if (suggestions && (suggestions.cards.length > 0 || suggestions.abilities.length > 0 || suggestions.subtypes.length > 0 || suggestions.licenses.length > 0)) {
      setIsOpen(true);
      setHighlightedIndex(-1);
    } else if (debouncedQuery.length >= 2) {
      setIsOpen(false);
    }
  }, [suggestions, debouncedQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus input when autoFocus prop is true
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      // Small delay to ensure the panel is fully rendered
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [autoFocus]);

  // Build flat list of suggestions for keyboard navigation (excluding already selected filters)
  const flatSuggestions = useCallback(() => {
    if (!suggestions) return [];

    const items: Array<{ type: FilterType; value: string }> = [];

    // Filter out cards that are already selected
    suggestions.cards.forEach(card => {
      const isSelected = selectedFilters.some(f => f.type === 'name' && f.value === card);
      if (!isSelected) {
        items.push({ type: 'name', value: card });
      }
    });

    // Filter out abilities that are already selected
    suggestions.abilities.forEach(ability => {
      const isSelected = selectedFilters.some(f => f.type === 'ability' && f.value === ability);
      if (!isSelected) {
        items.push({ type: 'ability', value: ability });
      }
    });

    // Filter out subtypes that are already selected
    suggestions.subtypes.forEach(subtype => {
      const isSelected = selectedFilters.some(f => f.type === 'subtype' && f.value === subtype);
      if (!isSelected) {
        items.push({ type: 'subtype', value: subtype });
      }
    });

    // Filter out licenses that are already selected
    suggestions.licenses.forEach(license => {
      const isSelected = selectedFilters.some(f => f.type === 'license' && f.value === license);
      if (!isSelected) {
        items.push({ type: 'license', value: license });
      }
    });

    return items;
  }, [suggestions, selectedFilters]);

  const allSuggestions = flatSuggestions();

  // Add filter
  const addFilter = useCallback((type: FilterType, value: string) => {
    // Cancel pending blur auto-submit
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }

    const filterTypeLabel = t.filters.filterTypes[type];
    const displayLabel = `${filterTypeLabel}: ${value}`;

    const newFilter: SelectedFilter = { type, value, displayLabel };

    // Check if filter already exists
    const exists = selectedFilters.some(f => f.type === type && f.value === value);
    if (!exists) {
      onFiltersChange([...selectedFilters, newFilter]);
    }

    setInputValue('');
    setDebouncedQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  }, [selectedFilters, onFiltersChange, t]);

  // Remove filter
  const removeFilter = useCallback((index: number) => {
    const newFilters = [...selectedFilters];
    newFilters.splice(index, 1);
    onFiltersChange(newFilters);
    inputRef.current?.focus();
  }, [selectedFilters, onFiltersChange]);

  // Submit pending input text as a free text filter
  const submitPendingText = useCallback(() => {
    const val = latestInputValueRef.current.trim();
    if (val && val.length >= 2) {
      const filterTypeLabel = t.filters.filterTypes.text;
      const displayLabel = `${filterTypeLabel}: ${val}`;
      const newFilter: SelectedFilter = { type: 'text', value: val, displayLabel };
      const exists = latestSelectedFiltersRef.current.some(f => f.type === 'text' && f.value === val);
      if (!exists) {
        latestOnFiltersChangeRef.current([...latestSelectedFiltersRef.current, newFilter]);
      }
      latestInputValueRef.current = '';
    }
  }, [t]);

  // Auto-submit text on blur (for mobile: when BottomSheet closes or user taps elsewhere)
  const handleBlur = useCallback(() => {
    if (!autoSubmitOnBlur) return;

    blurTimeoutRef.current = setTimeout(() => {
      submitPendingText();
      blurTimeoutRef.current = null;
    }, 150);
  }, [autoSubmitOnBlur, submitPendingText]);

  // On unmount: cancel pending blur timeout and auto-submit if needed
  const autoSubmitOnBlurRef = useRef(autoSubmitOnBlur);
  autoSubmitOnBlurRef.current = autoSubmitOnBlur;

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
      if (!autoSubmitOnBlurRef.current) return;
      // Submit any pending text (ref was already cleared if blur handler ran)
      const val = latestInputValueRef.current.trim();
      if (val && val.length >= 2) {
        const newFilter: SelectedFilter = { type: 'text', value: val, displayLabel: `Text: ${val}` };
        const exists = latestSelectedFiltersRef.current.some(f => f.type === 'text' && f.value === val);
        if (!exists) {
          latestOnFiltersChangeRef.current([...latestSelectedFiltersRef.current, newFilter]);
        }
      }
    };
  }, []);

  // Get chip styles based on filter type
  const getChipStyles = (type: FilterType) => {
    switch (type) {
      case 'name':
        return {
          bg: 'bg-blue-600/20',
          border: 'border-blue-500/30',
          text: 'text-blue-300',
          hoverText: 'hover:text-blue-200',
        };
      case 'ability':
        return {
          bg: 'bg-purple-600/20',
          border: 'border-purple-500/30',
          text: 'text-purple-300',
          hoverText: 'hover:text-purple-200',
        };
      case 'subtype':
        return {
          bg: 'bg-green-600/20',
          border: 'border-green-500/30',
          text: 'text-green-300',
          hoverText: 'hover:text-green-200',
        };
      case 'license':
        return {
          bg: 'bg-cyan-600/20',
          border: 'border-cyan-500/30',
          text: 'text-cyan-300',
          hoverText: 'hover:text-cyan-200',
        };
      case 'text':
        return {
          bg: 'bg-amber-600/20',
          border: 'border-amber-500/30',
          text: 'text-amber-300',
          hoverText: 'hover:text-amber-200',
        };
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (isOpen && allSuggestions.length > 0) {
        setHighlightedIndex(prev => (prev < allSuggestions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen && allSuggestions.length > 0) {
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : allSuggestions.length - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();

      if (isOpen && highlightedIndex >= 0 && highlightedIndex < allSuggestions.length) {
        // Select highlighted suggestion
        const selected = allSuggestions[highlightedIndex];
        addFilter(selected.type, selected.value);
      } else if (inputValue.trim() && inputValue.length >= 2) {
        // Create free text filter
        const filterTypeLabel = t.filters.filterTypes.text;
        const displayLabel = `${filterTypeLabel}: ${inputValue}`;
        const newFilter: SelectedFilter = { type: 'text', value: inputValue, displayLabel };
        onFiltersChange([...selectedFilters, newFilter]);
        setInputValue('');
        setDebouncedQuery('');
        setIsOpen(false);
      }
    } else if (e.key === 'Backspace' && inputValue === '' && selectedFilters.length > 0) {
      // Remove last chip on backspace when input is empty
      removeFilter(selectedFilters.length - 1);
    }
  }, [isOpen, highlightedIndex, allSuggestions, inputValue, selectedFilters, addFilter, removeFilter, onFiltersChange, t]);

  // Filter suggestions to exclude already selected items
  const filteredCards = suggestions?.cards.filter(
    card => !selectedFilters.some(f => f.type === 'name' && f.value === card)
  ) || [];

  const filteredAbilities = suggestions?.abilities.filter(
    ability => !selectedFilters.some(f => f.type === 'ability' && f.value === ability)
  ) || [];

  const filteredSubtypes = suggestions?.subtypes.filter(
    subtype => !selectedFilters.some(f => f.type === 'subtype' && f.value === subtype)
  ) || [];

  const filteredLicenses = suggestions?.licenses.filter(
    license => !selectedFilters.some(f => f.type === 'license' && f.value === license)
  ) || [];

  return (
    <div className="relative">
      {/* Input container with chips */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-800 border border-gray-700 rounded-lg focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500">
        {/* Selected filters as chips */}
        {selectedFilters.map((filter, index) => {
          const styles = getChipStyles(filter.type);
          return (
            <div
              key={`${filter.type}-${filter.value}-${index}`}
              className={`inline-flex items-center px-2 py-1 text-sm ${styles.bg} border ${styles.border} rounded-md`}
            >
              <span className={styles.text}>{filter.displayLabel}</span>
              <button
                type="button"
                onClick={() => removeFilter(index)}
                className={`ml-2 ${styles.text} ${styles.hoverText} focus:outline-none`}
                aria-label="Remove filter"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}

        {/* Input field */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          enterKeyHint="search"
          placeholder={selectedFilters.length === 0 ? (placeholder || t.filters.search.placeholder) : ''}
          className="flex-1 min-w-[80px] bg-transparent border-none outline-none text-gray-100 placeholder-gray-500"
        />
      </div>

      {/* Dropdown suggestions */}
      {isOpen && suggestions && (
        <div
          ref={dropdownRef}
          className={`absolute z-50 w-full bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-96 overflow-y-auto ${
            openUpward ? 'bottom-full mb-1' : 'mt-1'
          }`}
        >
          {/* Loading state */}
          {isLoading && (
            <div className="px-3 py-4 text-center text-gray-400 text-sm">
              {t.filters.search.loading}
            </div>
          )}

          {/* No results */}
          {!isLoading && filteredCards.length === 0 && filteredAbilities.length === 0 && filteredSubtypes.length === 0 && filteredLicenses.length === 0 && (
            <div className="px-3 py-4 text-center text-gray-400 text-sm">
              {t.filters.search.noResults}
            </div>
          )}

          {/* Cards section */}
          {filteredCards.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 sticky top-0">
                {t.filters.categories.cards} ({filteredCards.length})
              </div>
              {filteredCards.map((card, idx) => {
                const globalIndex = idx;
                return (
                  <button
                    key={`card-${idx}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('name', card)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <FileText className="mr-2 text-blue-400" size={18} />
                    <span className="text-gray-100">{card}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Abilities section */}
          {filteredAbilities.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.categories.abilities} ({filteredAbilities.length})
              </div>
              {filteredAbilities.map((ability, idx) => {
                const globalIndex = filteredCards.length + idx;
                return (
                  <button
                    key={`ability-${idx}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('ability', ability)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <Zap className="mr-2 text-purple-400" size={18} />
                    <span className="text-gray-100">{ability}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Subtypes section */}
          {filteredSubtypes.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.categories.subtypes} ({filteredSubtypes.length})
              </div>
              {filteredSubtypes.map((subtype, idx) => {
                const globalIndex = filteredCards.length + filteredAbilities.length + idx;
                return (
                  <button
                    key={`subtype-${idx}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('subtype', subtype)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <Tag className="mr-2 text-green-400" size={18} />
                    <span className="text-gray-100">{subtype}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Licenses section */}
          {filteredLicenses.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.categories.licenses} ({filteredLicenses.length})
              </div>
              {filteredLicenses.map((license, idx) => {
                const globalIndex = filteredCards.length + filteredAbilities.length + filteredSubtypes.length + idx;
                return (
                  <button
                    key={`license-${idx}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('license', license)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <Film className="mr-2 text-cyan-400" size={18} />
                    <span className="text-gray-100">{license}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

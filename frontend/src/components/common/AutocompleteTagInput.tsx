import { useState, useRef, useEffect, useCallback } from 'react';

interface AutocompleteTagInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  suggestions: string[];
  placeholder?: string;
  /** If true, only values from suggestions are allowed */
  restrictToSuggestions?: boolean;
}

export function AutocompleteTagInput({
  values,
  onChange,
  suggestions,
  placeholder = '',
  restrictToSuggestions = false,
}: AutocompleteTagInputProps) {
  const [input, setInput] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = input.trim()
    ? suggestions
        .filter(
          (s) =>
            s.toLowerCase().includes(input.toLowerCase()) &&
            !values.includes(s)
        )
        .sort((a, b) => {
          const lq = input.toLowerCase();
          const aStarts = a.toLowerCase().startsWith(lq);
          const bStarts = b.toLowerCase().startsWith(lq);
          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
          return a.localeCompare(b);
        })
        .slice(0, 8)
    : [];

  useEffect(() => {
    setHighlightIndex(-1);
  }, [input]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const addValue = useCallback(
    (val: string) => {
      const trimmed = val.trim();
      if (!trimmed) return;
      if (values.includes(trimmed)) return;
      if (restrictToSuggestions && !suggestions.includes(trimmed)) return;
      onChange([...values, trimmed]);
      setInput('');
      setShowDropdown(false);
    },
    [values, onChange, suggestions, restrictToSuggestions]
  );

  const removeValue = (val: string) => {
    onChange(values.filter((v) => v !== val));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightIndex >= 0 && highlightIndex < filtered.length) {
        addValue(filtered[highlightIndex]);
      } else if (!restrictToSuggestions && input.trim()) {
        addValue(input);
      } else if (filtered.length === 1) {
        addValue(filtered[0]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    } else if (e.key === 'Backspace' && !input && values.length > 0) {
      removeValue(values[values.length - 1]);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Tags + input */}
      <div
        className="flex flex-wrap gap-1.5 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus-within:border-purple-500 min-h-[42px] cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {values.map((v) => (
          <span
            key={v}
            className="flex items-center gap-1 px-2 py-0.5 text-sm bg-gray-600 text-gray-200 rounded"
          >
            {v}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeValue(v);
              }}
              className="text-gray-400 hover:text-red-400 text-xs ml-0.5"
            >
              &times;
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          placeholder={values.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] bg-transparent text-white text-sm outline-none placeholder-gray-500"
        />
      </div>

      {/* Dropdown */}
      {showDropdown && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full bg-gray-700 border border-gray-600 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filtered.map((item, idx) => (
            <button
              key={item}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                addValue(item);
              }}
              onMouseEnter={() => setHighlightIndex(idx)}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                idx === highlightIndex
                  ? 'bg-purple-600/30 text-white'
                  : 'text-gray-300 hover:bg-gray-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

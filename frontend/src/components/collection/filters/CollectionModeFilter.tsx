import { useEffect, useRef } from 'react';
import { CollectionMode } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface CollectionModeFilterProps {
  value: CollectionMode;
  playsetQuantity: number;
  onChange: (value: CollectionMode) => void;
  onPlaysetQuantityChange: (quantity: number) => void;
  className?: string;
}

export function CollectionModeFilter({
  value,
  playsetQuantity,
  onChange,
  onPlaysetQuantityChange,
  className = ''
}: CollectionModeFilterProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus and select input when switching to 'play' mode
  useEffect(() => {
    if (value === 'play' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [value]);

  const handleModeClick = (mode: CollectionMode) => {
    onChange(mode);
    // If clicking on 'play' (even if already selected), focus and select the input
    if (mode === 'play') {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, 0);
    }
  };

  return (
    <div className={className}>
      <label className="sr-only">
        {t.collection?.collectionMode || 'Mode Collection'}
      </label>
      <div className="flex gap-2 items-center">
        <div className="flex bg-gray-700 rounded-lg p-1 flex-1">
          {(['master', 'play'] as CollectionMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => handleModeClick(mode)}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${
                value === mode
                  ? 'bg-amber-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              {t.collection?.[mode] || mode}
            </button>
          ))}
        </div>
        {/* Playset Quantity */}
        {value === 'play' && (
          <input
            ref={inputRef}
            type="text"
            value={playsetQuantity}
            onKeyDown={(e) => {
              // Allow only numbers, backspace, delete, arrows, tab
              if (
                !/^\d$/.test(e.key) &&
                e.key !== 'Backspace' &&
                e.key !== 'Delete' &&
                e.key !== 'ArrowLeft' &&
                e.key !== 'ArrowRight' &&
                e.key !== 'Tab'
              ) {
                e.preventDefault();
              }
            }}
            onChange={(e) => {
              const value = parseInt(e.target.value) || 1;
              if (value >= 1 && value <= 99) {
                onPlaysetQuantityChange(value);
              }
            }}
            className="w-16 px-2 py-1 bg-gray-700 text-white rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all text-center"
          />
        )}
      </div>
    </div>
  );
}

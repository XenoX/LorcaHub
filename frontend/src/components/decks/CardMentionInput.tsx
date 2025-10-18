import { useState, useRef, useEffect, KeyboardEvent, ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Card } from '../../types/card.types';
import { CardRarity } from '../../types/card.types';

interface CardMentionInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  className?: string;
}

interface MentionSuggestion {
  card: Card;
  displayName: string;
}

export function CardMentionInput({
  value,
  onChange,
  placeholder,
  maxLength = 1000,
  rows = 3,
  className = '',
}: CardMentionInputProps) {
  const { language } = useLanguage();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Get cursor position when it changes
  const handleCursorChange = () => {
    if (textareaRef.current) {
      setCursorPosition(textareaRef.current.selectionStart);
    }
  };

  // Detect if we're typing a mention
  useEffect(() => {
    const textBeforeCursor = value.substring(0, cursorPosition);
    const lastHashIndex = textBeforeCursor.lastIndexOf('#');

    if (lastHashIndex !== -1) {
      const textAfterHash = textBeforeCursor.substring(lastHashIndex + 1);

      // Check if there's a newline after the # (which would end the mention)
      // Spaces are now allowed to support multi-word card names
      if (textAfterHash.includes('\n')) {
        setShowSuggestions(false);
        setSearchQuery('');
        return;
      }

      // Show suggestions if we have at least 2 characters after #
      if (textAfterHash.length >= 2) {
        setSearchQuery(textAfterHash);
        setShowSuggestions(true);
        setSelectedIndex(0);
      } else if (textAfterHash.length === 0) {
        // Just typed #, wait for more characters
        setShowSuggestions(false);
        setSearchQuery('');
      }
    } else {
      setShowSuggestions(false);
      setSearchQuery('');
    }
  }, [value, cursorPosition]);

  // Search for cards
  const { data: searchResults } = useQuery({
    queryKey: ['cardMentionSearch', searchQuery, language],
    queryFn: async () => {
      if (searchQuery.length < 2) return [];

      const results = await cardService.searchCards({
        query: searchQuery,
        language,
        limit: 20,
        rarities: [
          CardRarity.COMMON,
          CardRarity.UNCOMMON,
          CardRarity.RARE,
          CardRarity.SUPER_RARE,
          CardRarity.LEGENDARY,
        ],
        searchMode: 'name',
        deduplicate: true, // Deduplicate for card mentions to avoid showing multiple versions
      });

      return results.cards.map((card) => {
        const translation = card.translations.find((t) => t.language === language) || card.translations[0];
        return {
          card,
          displayName: translation?.fullName || card.id,
        };
      });
    },
    enabled: searchQuery.length >= 2,
  });

  const suggestions: MentionSuggestion[] = searchResults || [];

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    handleCursorChange();
  };

  const handleKeyUp = () => {
    handleCursorChange();
  };

  const handleClick = () => {
    handleCursorChange();
  };

  const insertMention = (globalId: number, _displayName: string) => {
    const textBeforeCursor = value.substring(0, cursorPosition);
    const textAfterCursor = value.substring(cursorPosition);
    const lastHashIndex = textBeforeCursor.lastIndexOf('#');

    if (lastHashIndex !== -1) {
      // Replace #query with {#globalId}
      const beforeHash = value.substring(0, lastHashIndex);
      const globalIdStr = globalId.toString();
      const newValue = `${beforeHash}{#${globalIdStr}} ${textAfterCursor}`;
      onChange(newValue);

      // Move cursor after the inserted mention
      const newCursorPosition = lastHashIndex + globalIdStr.length + 4; // {#...} + space
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = newCursorPosition;
          textareaRef.current.selectionEnd = newCursorPosition;
          textareaRef.current.focus();
        }
      }, 0);
    }

    setShowSuggestions(false);
    setSearchQuery('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % suggestions.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
        break;
      case 'Enter':
        if (showSuggestions) {
          e.preventDefault();
          const selected = suggestions[selectedIndex];
          if (selected) {
            insertMention(selected.card.globalId, selected.displayName);
          }
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowSuggestions(false);
        setSearchQuery('');
        break;
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onClick={handleClick}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        className={className}
      />

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute left-0 right-0 mt-1 bg-gray-700 border border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto z-50"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion.card.id}
              type="button"
              onClick={() => insertMention(suggestion.card.globalId, suggestion.displayName)}
              className={`w-full px-4 py-2 text-left hover:bg-gray-600 transition flex items-center gap-3 ${
                index === selectedIndex ? 'bg-gray-600' : ''
              }`}
            >
              {/* Card thumbnail */}
              <img
                src={suggestion.card.imageUrl}
                alt={suggestion.displayName}
                className="w-10 h-14 object-cover rounded"
              />

              {/* Card info */}
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">
                  {suggestion.displayName}
                </p>
                <p className="text-gray-400 text-xs">
                  {suggestion.card.type} • {suggestion.card.cost} ink
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

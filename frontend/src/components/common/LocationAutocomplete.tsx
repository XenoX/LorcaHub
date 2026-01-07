import { useEffect, useRef, useState, useCallback } from 'react';
import { useGooglePlaces, fetchPlaceAutocomplete, fetchPlaceDetails, generateSessionToken } from '../../hooks/useGooglePlaces';

export interface LocationData {
  text: string;
  lat?: number;
  lng?: number;
  viewport?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  countryCode?: string;
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onLocationChange?: (location: LocationData) => void;
  placeholder?: string;
  className?: string;
  maxLength?: number;
}

interface Suggestion {
  placeId: string;
  description: string;
}

export function LocationAutocomplete({
  value,
  onChange,
  onLocationChange,
  placeholder,
  className,
  maxLength = 200,
}: LocationAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isAvailable } = useGooglePlaces();
  const [localValue, setLocalValue] = useState(value);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sessionToken] = useState(() => generateSessionToken());
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSuggestions = useCallback(
    async (input: string) => {
      if (!input || input.length < 2) {
        setSuggestions([]);
        return;
      }

      try {
        const results = await fetchPlaceAutocomplete(input, sessionToken);
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
        setSuggestions([]);
      }
    },
    [sessionToken]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange(newValue);

    // Debounce API calls
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(newValue);
    }, 300);
  };

  const handleSelectSuggestion = async (suggestion: Suggestion) => {
    setLocalValue(suggestion.description);
    onChange(suggestion.description);
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);

    // Fetch coordinates and viewport if onLocationChange callback is provided
    if (onLocationChange) {
      const details = await fetchPlaceDetails(suggestion.placeId);
      if (details) {
        onLocationChange({
          text: suggestion.description,
          lat: details.lat,
          lng: details.lng,
          viewport: details.viewport,
          countryCode: details.countryCode,
        });
      } else {
        onLocationChange({ text: suggestion.description });
      }
    }
  };

  // Handle blur: if user typed without selecting a suggestion, try to geocode
  const handleBlur = async () => {
    // Small delay to allow click on suggestion to complete
    setTimeout(async () => {
      if (!localValue || localValue.length < 2 || !onLocationChange) return;

      // If suggestions are visible, user might click on one - don't interfere
      if (showSuggestions && suggestions.length > 0) return;

      // Try to fetch suggestions and use the first one to get country code
      try {
        const results = await fetchPlaceAutocomplete(localValue, sessionToken);
        if (results.length > 0) {
          const details = await fetchPlaceDetails(results[0].placeId);
          if (details?.countryCode) {
            onLocationChange({
              text: localValue,
              lat: details.lat,
              lng: details.lng,
              viewport: details.viewport,
              countryCode: details.countryCode,
            });
          }
        }
      } catch (error) {
        // Silently fail - country code is optional
      }
    }, 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setSelectedIndex(-1);
    }
  };

  // Fallback to regular input if Google Places is not available
  if (!isAvailable) {
    return (
      <div>
        <input
          ref={inputRef}
          type="text"
          value={localValue}
          onChange={handleChange}
          placeholder={placeholder}
          className={className}
          maxLength={maxLength}
        />
        <p className="text-xs text-yellow-400 mt-1">
          ℹ️ Autocomplétion désactivée (clé API Google Maps non configurée)
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={className}
        maxLength={maxLength}
        autoComplete="off"
      />

      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
        >
          {suggestions.map((suggestion, index) => (
            <div
              key={suggestion.placeId}
              className={`px-4 py-2 cursor-pointer transition-colors ${
                index === selectedIndex
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-200 hover:bg-gray-700'
              }`}
              onClick={() => handleSelectSuggestion(suggestion)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              {suggestion.description}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

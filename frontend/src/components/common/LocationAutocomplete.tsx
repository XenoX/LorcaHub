import { useEffect, useRef, useState } from 'react';
import { useGooglePlaces } from '../../hooks/useGooglePlaces';

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  maxLength?: number;
}

export function LocationAutocomplete({
  value,
  onChange,
  placeholder,
  className,
  maxLength = 200,
}: LocationAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const { isLoaded, isAvailable } = useGooglePlaces();
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (!isLoaded || !isAvailable || !inputRef.current) {
      return;
    }

    // Initialize autocomplete
    autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
      types: ['(cities)'],
      fields: ['formatted_address', 'geometry', 'name'],
    });

    // Handle place selection
    const listener = autocompleteRef.current.addListener('place_changed', () => {
      const place = autocompleteRef.current?.getPlace();
      if (place && place.formatted_address) {
        const newValue = place.formatted_address;
        setLocalValue(newValue);
        onChange(newValue);
      }
    });

    return () => {
      if (listener) {
        google.maps.event.removeListener(listener);
      }
    };
  }, [isLoaded, isAvailable, onChange]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange(newValue);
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
    <input
      ref={inputRef}
      type="text"
      value={localValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
      maxLength={maxLength}
    />
  );
}

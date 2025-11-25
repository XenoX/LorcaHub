import { useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { userService, UserSearchResult } from '../../services/userService';
import { User } from 'lucide-react';

interface UserAutocompleteProps {
  value: string;
  onChange: (userId: string, displayName: string) => void;
  placeholder?: string;
  className?: string;
  label?: ReactNode;
}

export function UserAutocomplete({
  value,
  onChange,
  placeholder = 'Rechercher un utilisateur...',
  className,
  label,
}: UserAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<UserSearchResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load user details when value changes
  useEffect(() => {
    const loadUser = async () => {
      if (value) {
        // Check if we need to load the user (either no user selected or different ID)
        if (!selectedUser || selectedUser.id !== value) {
          try {
            const user = await userService.getUserById(value);
            setSelectedUser(user);
            setSearchQuery(user.displayName);
          } catch (error) {
            console.error('Error loading user:', error);
            // If we can't load the user, just show the ID
            setSearchQuery(value);
          }
        }
      } else if (!value) {
        // Value was cleared
        setSelectedUser(null);
        setSearchQuery('');
      }
    };

    loadUser();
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

  const fetchSuggestions = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const results = await userService.searchUsers(query);
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
      setSelectedIndex(-1);
    } catch (error) {
      console.error('Error fetching user suggestions:', error);
      setSuggestions([]);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchQuery(newValue);
    setSelectedUser(null);

    // If user clears the input, also clear the value
    if (!newValue) {
      onChange('', '');
    }

    // Debounce API calls
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(newValue);
    }, 300);
  };

  const handleSelectSuggestion = (user: UserSearchResult) => {
    setSearchQuery(user.displayName);
    setSelectedUser(user);
    onChange(user.id, user.displayName);
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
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

  return (
    <div className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
          <User size={18} />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={className}
          autoComplete="off"
          style={{ paddingLeft: '2.5rem' }}
        />
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
        >
          {suggestions.map((user, index) => (
            <div
              key={user.id}
              className={`px-4 py-2 cursor-pointer transition-colors flex items-center gap-3 ${
                index === selectedIndex
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-200 hover:bg-gray-700'
              }`}
              onClick={() => handleSelectSuggestion(user)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.displayName}
                  className="w-8 h-8 rounded-full"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                  <User size={16} />
                </div>
              )}
              <div className="flex-1">
                <div className="font-medium">{user.displayName}</div>
                {user.username && user.discordUsername && user.username !== user.discordUsername && (
                  <div className="text-xs text-gray-400">
                    {user.username} • {user.discordUsername}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { getAdminCards, type AdminCard } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';

interface ReplacementCardPickerProps {
  value: AdminCard | null;
  onChange: (card: AdminCard | null) => void;
}

export function ReplacementCardPicker({ value, onChange }: ReplacementCardPickerProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<AdminCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (value || debouncedQuery.trim().length < 2) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    getAdminCards({ query: debouncedQuery, isCustom: false, limit: 8 })
      .then((data) => {
        if (!cancelled) setResults(data.cards);
      })
      .catch((err) => {
        console.error('Error searching official cards:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, value]);

  if (value) {
    return (
      <div className="flex items-center gap-3 bg-gray-900 border border-gray-700 rounded-lg p-2">
        <img
          src={value.thumbnailUrl || value.imageUrl}
          alt={value.fullName}
          className="w-10 h-14 object-cover rounded"
        />
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm truncate">{value.fullName}</p>
          <p className="text-gray-500 text-xs">
            {value.setCode} · #{value.number}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onChange(null);
            setQuery('');
          }}
          className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
        >
          {t.admin.cards.pickReplacementClear}
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.admin.cards.pickReplacementSearchPlaceholder}
        className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
      />
      {debouncedQuery.trim().length >= 2 && (
        <div className="mt-2 max-h-56 overflow-y-auto border border-gray-700 rounded-lg divide-y divide-gray-700">
          {loading && (
            <p className="px-3 py-2 text-sm text-gray-400">{t.filters.search.loading}</p>
          )}
          {!loading && results.length === 0 && (
            <p className="px-3 py-2 text-sm text-gray-400">{t.admin.cards.pickReplacementNoResults}</p>
          )}
          {!loading &&
            results.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onChange(card)}
                className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-700 transition-colors text-left"
              >
                <img
                  src={card.thumbnailUrl || card.imageUrl}
                  alt={card.fullName}
                  className="w-8 h-11 object-cover rounded"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm truncate">{card.fullName}</p>
                  <p className="text-gray-500 text-xs">
                    {card.setCode} · #{card.number}
                  </p>
                </div>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

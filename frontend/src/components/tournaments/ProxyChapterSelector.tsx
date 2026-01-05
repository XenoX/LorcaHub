import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { setService, Set } from '../../services/setService';
import { TournamentFormat } from '../../types/tournament.types';
import { useLanguage, useTranslation } from '../../i18n/LanguageContext';
import { ChevronDown, Check, X } from 'lucide-react';

interface ProxyChapterSelectorProps {
  selectedSets: string[];
  onChange: (sets: string[]) => void;
  format: TournamentFormat;
}

export function ProxyChapterSelector({ selectedSets, onChange, format }: ProxyChapterSelectorProps) {
  const { language } = useLanguage();
  const t = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch all sets
  const { data: allSets = [] } = useQuery({
    queryKey: ['sets', language],
    queryFn: () => setService.getAllSets(language),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  // Filter sets: only expansions, and if CORE format, only coreAllowed sets
  const availableSets = allSets
    .filter((s: Set) => s.type === 'expansion')
    .filter((s: Set) => format === TournamentFormat.INFINITY || s.coreAllowed)
    .sort((a: Set, b: Set) => a.number - b.number);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleSet = (setCode: string) => {
    if (selectedSets.includes(setCode)) {
      onChange(selectedSets.filter(s => s !== setCode));
    } else {
      onChange([...selectedSets, setCode]);
    }
  };

  const clearSelection = () => {
    onChange([]);
  };

  // Get selected set names for display
  const getSelectedSetNames = () => {
    if (selectedSets.length === 0) {
      return t.tournaments.form.proxyAllChapters || 'Tous les chapitres';
    }

    const selectedSetObjects = availableSets.filter(s => selectedSets.includes(s.setCode));
    if (selectedSetObjects.length <= 2) {
      return selectedSetObjects.map(s => `Ch. ${s.setCode}`).join(', ');
    }
    return `${selectedSetObjects.length} ${t.tournaments.form.proxyChaptersSelected || 'chapitres sélectionnés'}`;
  };

  return (
    <div className="mt-3 animate-in fade-in duration-300">
      <label className="block text-sm font-medium text-gray-300 mb-2">
        {t.tournaments.form.proxyChaptersLabel || 'Chapitres autorisés en proxy'}
      </label>

      <div className="relative" ref={dropdownRef}>
        {/* Dropdown trigger */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 flex items-center justify-between"
        >
          <span className={selectedSets.length === 0 ? 'text-gray-400' : 'text-white'}>
            {getSelectedSetNames()}
          </span>
          <div className="flex items-center gap-2">
            {selectedSets.length > 0 && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  clearSelection();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    clearSelection();
                  }
                }}
                className="p-1 hover:bg-gray-600 rounded-full transition cursor-pointer"
                title={t.common?.clearAll || 'Effacer'}
              >
                <X size={14} className="text-gray-400 hover:text-white" />
              </span>
            )}
            <ChevronDown
              size={18}
              className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {/* Dropdown menu */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto">
            {availableSets.map((set) => (
              <button
                key={set.id}
                type="button"
                onClick={() => toggleSet(set.setCode)}
                className={`w-full px-4 py-2 text-left flex items-center justify-between hover:bg-gray-700 transition ${
                  selectedSets.includes(set.setCode) ? 'bg-purple-900/30' : ''
                }`}
              >
                <span className="text-white">
                  <span className="text-purple-400 font-medium">Ch. {set.setCode}</span>
                  <span className="text-gray-400 mx-2">—</span>
                  <span>{set.name}</span>
                </span>
                {selectedSets.includes(set.setCode) && (
                  <Check size={18} className="text-purple-400" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 mt-2">
        {t.tournaments.form.proxyChaptersHelp || 'Sélectionnez les chapitres pour lesquels les proxies sont autorisées. Si aucun n\'est sélectionné, les proxies sont autorisées pour tous les chapitres.'}
      </p>
    </div>
  );
}

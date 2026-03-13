import { Globe, Crown, FolderOpen, Filter, UsersRound, RotateCcw, Star } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface MobileDecksBarProps {
  activeTab: 'community' | 'official' | 'myDecks' | 'teamDecks' | 'following';
  onTabChange: (tab: 'community' | 'official' | 'myDecks' | 'teamDecks' | 'following') => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
  isFilterOpen?: boolean;
  onReset?: () => void;
}

export function MobileDecksBar({
  activeTab,
  onTabChange,
  activeFiltersCount,
  onFilterClick,
  isFilterOpen,
  onReset,
}: MobileDecksBarProps) {
  const { t } = useLanguage();

  const tabs = [
    {
      id: 'community' as const,
      icon: Globe,
      label: t.decks?.communityShort || 'Communauté',
    },
    {
      id: 'official' as const,
      icon: Crown,
      label: t.decks?.officialShort || 'Officiel',
    },
    {
      id: 'myDecks' as const,
      icon: FolderOpen,
      label: t.decks?.myDecks || 'Mes decks',
    },
    {
      id: 'teamDecks' as const,
      icon: UsersRound,
      label: t.decks?.teamDecksShort || 'Équipe',
    },
    {
      id: 'following' as const,
      icon: Star,
      label: t.decks?.followingDecksShort || 'Suivis',
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-2 py-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0.5rem))' }}>
      <div className="flex gap-1">
        {/* Tab buttons */}
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-lg transition ${
                isActive
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] truncate max-w-full px-1">{tab.label}</span>
            </button>
          );
        })}

        {/* Reset button - only show when there are active filters */}
        {activeFiltersCount > 0 && onReset && (
          <button
            onClick={onReset}
            className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
            title={t.filters?.reset || 'Reset'}
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        )}

        {/* Filter button */}
        <button
          onClick={onFilterClick}
          className={`relative flex items-center justify-center px-4 py-2.5 rounded-lg transition shrink-0 ${
            isFilterOpen
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600'
          }`}
        >
          <Filter className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

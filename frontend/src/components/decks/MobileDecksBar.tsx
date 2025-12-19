import { Globe, Crown, FolderOpen, Filter, UsersRound } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface MobileDecksBarProps {
  activeTab: 'community' | 'official' | 'myDecks' | 'teamDecks';
  onTabChange: (tab: 'community' | 'official' | 'myDecks' | 'teamDecks') => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
  isFilterOpen?: boolean;
}

export function MobileDecksBar({
  activeTab,
  onTabChange,
  activeFiltersCount,
  onFilterClick,
  isFilterOpen,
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
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-2 py-2">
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

        {/* Filter button */}
        <button
          onClick={onFilterClick}
          className={`relative flex flex-col items-center gap-0.5 py-2 px-4 rounded-lg transition ${
            isFilterOpen
              ? 'bg-purple-600 text-white'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Filter className="w-5 h-5" />
          <span className="text-[10px]">{t.collection?.filters || 'Filtres'}</span>
          {activeFiltersCount > 0 && (
            <span className="absolute top-0.5 right-2 bg-amber-500 text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

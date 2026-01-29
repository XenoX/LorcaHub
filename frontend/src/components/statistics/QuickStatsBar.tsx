import { useLanguage } from '@/i18n/LanguageContext';
import { Users, Swords } from 'lucide-react';

interface QuickStatsBarProps {
  totalDecks: number;
  totalMatches: number;
}

export function QuickStatsBar({ totalDecks, totalMatches }: QuickStatsBarProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6 mb-8">
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 rounded-full">
        <Users size={16} className="text-amber-400" />
        <span className="text-white font-medium">{totalDecks.toLocaleString()}</span>
        <span className="text-gray-400 text-sm">{t.statistics.decksAnalyzed}</span>
      </div>

      <span className="text-gray-600 hidden md:inline">•</span>

      <div className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 rounded-full">
        <Swords size={16} className="text-purple-400" />
        <span className="text-white font-medium">{totalMatches.toLocaleString()}</span>
        <span className="text-gray-400 text-sm">{t.statistics.matchesPlayed}</span>
      </div>
    </div>
  );
}

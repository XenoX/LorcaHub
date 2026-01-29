import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { Trophy } from 'lucide-react';
import type { WinRateByColorStats } from '@/services/statisticsService';

interface WinRatesTableProps {
  data: WinRateByColorStats[];
}

export function WinRatesTable({ data }: WinRatesTableProps) {
  const { t } = useLanguage();

  // Parse colors from colorKey
  const parseColors = (colorKey: string) => colorKey.split('/');

  // Translate color names
  const translateColorKey = (colorKey: string) => {
    return colorKey
      .split('/')
      .map((color) => t.statistics[color as keyof typeof t.statistics] || color)
      .join('/');
  };

  // Get color for win rate
  const getWinRateColor = (rate: number) => {
    if (rate >= 55) return 'text-green-400';
    if (rate >= 50) return 'text-amber-400';
    if (rate >= 45) return 'text-orange-400';
    return 'text-red-400';
  };

  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-4 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.winRates}
        </h3>
        <div className="text-center py-8">
          <Trophy size={48} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-500">{t.statistics.noWinRateData}</p>
          <p className="text-gray-600 text-sm mt-1">{t.statistics.minimumMatches}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 md:p-6">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.winRates}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {t.statistics.winRatesDescription}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-sm text-gray-400 border-b border-gray-700/50">
              <th className="pb-3 font-medium">#</th>
              <th className="pb-3 font-medium">{t.statistics.colors}</th>
              <th className="pb-3 font-medium text-right">{t.statistics.winRate}</th>
              <th className="pb-3 font-medium text-right">{t.statistics.wins}</th>
              <th className="pb-3 font-medium text-right">{t.statistics.matches}</th>
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 15).map((item, index) => {
              const colors = parseColors(item.colorKey);
              return (
                <tr
                  key={item.colorKey}
                  className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors"
                >
                  <td className="py-2 text-gray-500">{index + 1}</td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {colors.map((color) => (
                          <ColorIcon key={color} color={color} size="sm" />
                        ))}
                      </div>
                      <span className="text-sm text-gray-300 hidden sm:inline">
                        {translateColorKey(item.colorKey)}
                      </span>
                    </div>
                  </td>
                  <td className={`py-2 text-right font-bold ${getWinRateColor(item.winRate)}`}>
                    {item.winRate}%
                  </td>
                  <td className="py-2 text-right text-gray-400">{item.wins}</td>
                  <td className="py-2 text-right text-gray-400">{item.totalMatches}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcon } from '@/components/cards/ColorIcon';
import type { BiColorStats } from '@/services/statisticsService';

interface BiColorPopularityChartProps {
  data: BiColorStats[];
}

const COLOR_HEX: Record<string, string> = {
  Amber: '#f59e0b',
  Amethyst: '#8b5cf6',
  Emerald: '#10b981',
  Ruby: '#ef4444',
  Sapphire: '#3b82f6',
  Steel: '#6b7280',
};

export function BiColorPopularityChart({ data }: BiColorPopularityChartProps) {
  const { t } = useLanguage();

  // Translate color names
  const translateColorKey = (colorKey: string) => {
    return colorKey
      .split('/')
      .map((color) => t.statistics[color as keyof typeof t.statistics] || color)
      .join('/');
  };

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        {t.statistics.noArchetypes}
      </div>
    );
  }

  // Find max count for scaling
  const maxCount = Math.max(...data.map((d) => d.count));

  return (
    <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 md:p-8 border-l-4 border-amber-500 shadow-lg">
      <h3 className="text-xl font-semibold text-white mb-2">
        {t.statistics.biColorPopularity}
      </h3>
      <p className="text-sm text-gray-400 mb-6">
        {t.statistics.biColorPopularityDescription}
      </p>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {data.map((item) => (
          <div key={item.colorKey} className="group bg-gray-800/30 rounded-lg p-3">
            {/* Color combination label */}
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {item.colors.map((color) => (
                    <ColorIcon key={color} color={color} size="sm" />
                  ))}
                </div>
                <span className="text-sm text-gray-300">{translateColorKey(item.colorKey)}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="text-gray-400">
                  {item.count} {item.count === 1 ? t.statistics.deck : t.statistics.decks}
                </span>
                <span className="text-amber-400 font-medium">
                  {item.percentage}%
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="relative h-6 bg-gray-700/50 rounded overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 rounded transition-all duration-500"
                style={{
                  width: `${maxCount > 0 ? (item.count / maxCount) * 100 : 0}%`,
                  background: `linear-gradient(to right, ${COLOR_HEX[item.colors[0]] || '#6b7280'}, ${COLOR_HEX[item.colors[1]] || '#6b7280'})`,
                }}
              />
              {/* Core/Infinity split indicator */}
              {item.count > 0 && (
                <div className="absolute inset-0 flex items-center justify-end px-2 text-xs">
                  <span className="text-gray-200 bg-gray-900/50 px-2 py-0.5 rounded">
                    {t.statistics.core}: {item.coreCount} | {t.statistics.infinity}: {item.infinityCount}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

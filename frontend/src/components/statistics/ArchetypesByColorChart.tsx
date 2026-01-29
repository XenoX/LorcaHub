import { useState, useMemo } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcon } from '@/components/cards/ColorIcon';
import type { ArchetypeByColorStats } from '@/services/statisticsService';

interface ArchetypesByColorChartProps {
  data: ArchetypeByColorStats[];
}

const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

export function ArchetypesByColorChart({ data }: ArchetypesByColorChartProps) {
  const { t } = useLanguage();

  // Filter only bi-colors and sort by official color order
  const sortedData = useMemo(() => {
    return [...data]
      .filter((item) => item.colorKey.split('/').length === 2)
      .sort((a, b) => {
        const colorsA = a.colorKey.split('/');
        const colorsB = b.colorKey.split('/');

        // Compare first color
        const firstColorDiff = COLOR_ORDER.indexOf(colorsA[0]) - COLOR_ORDER.indexOf(colorsB[0]);
        if (firstColorDiff !== 0) return firstColorDiff;

        // If first color is the same, compare second color
        return COLOR_ORDER.indexOf(colorsA[1]) - COLOR_ORDER.indexOf(colorsB[1]);
      });
  }, [data]);

  const [selectedColorKey, setSelectedColorKey] = useState<string | null>(
    sortedData.length > 0 ? sortedData[0].colorKey : null
  );

  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-4 md:p-6 border-t-2 border-purple-500/50">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.archetypesByColor}
        </h3>
        <p className="text-center py-8 text-gray-500">
          {t.statistics.noArchetypes}
        </p>
      </div>
    );
  }

  const selectedStats = sortedData.find((d) => d.colorKey === selectedColorKey);

  // Parse colors from colorKey
  const parseColors = (colorKey: string) => colorKey.split('/');

  // Get max for scaling
  const maxCount = selectedStats
    ? Math.max(...selectedStats.archetypes.map((a) => a.count))
    : 0;

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 md:p-6 border-t-2 border-purple-500/50">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.archetypesByColor}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {t.statistics.archetypesByColorDescription}
      </p>

      {/* Color combination selector */}
      <div className="flex flex-wrap gap-2 mb-6 max-h-32 overflow-y-auto custom-scrollbar">
        {sortedData.slice(0, 15).map((item) => {
          const colors = parseColors(item.colorKey);
          return (
            <button
              key={item.colorKey}
              onClick={() => setSelectedColorKey(item.colorKey)}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg transition-all text-xs ${
                selectedColorKey === item.colorKey
                  ? 'bg-amber-600/20 border-amber-500/50 border'
                  : 'bg-gray-700/50 border-gray-600/50 border hover:border-gray-500'
              }`}
            >
              {colors.map((color) => (
                <ColorIcon key={color} color={color} size="sm" />
              ))}
            </button>
          );
        })}
      </div>

      {/* Archetypes for selected color combination */}
      {selectedStats && selectedStats.archetypes.length > 0 ? (
        <div className="space-y-3">
          {selectedStats.archetypes.map((archetype) => (
            <div key={archetype.name}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-300">{archetype.name}</span>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-gray-400">
                    {archetype.count} {archetype.count === 1 ? t.statistics.deck : t.statistics.decks}
                  </span>
                  <span className="text-amber-400 font-medium">
                    {archetype.percentage}%
                  </span>
                </div>
              </div>
              <div className="h-4 bg-gray-700/50 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-purple-500 rounded transition-all duration-500"
                  style={{ width: `${maxCount > 0 ? (archetype.count / maxCount) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center py-4 text-gray-500">
          {t.statistics.selectColorCombination}
        </p>
      )}
    </div>
  );
}

import { useState, useMemo } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcons } from '@/components/cards/ColorIcon';
import { Grid3X3 } from 'lucide-react';
import type { MatchupMatrixEntry } from '@/services/statisticsService';

interface MatchupMatrixChartProps {
  data: MatchupMatrixEntry[];
}

const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

// All 15 bi-color combinations
const BI_COLOR_KEYS = (() => {
  const keys: string[] = [];
  for (let i = 0; i < COLOR_ORDER.length; i++) {
    for (let j = i + 1; j < COLOR_ORDER.length; j++) {
      keys.push(`${COLOR_ORDER[i]}/${COLOR_ORDER[j]}`);
    }
  }
  return keys;
})();

function getWinRateBg(winRate: number): string {
  if (winRate >= 60) return 'bg-green-700/80';
  if (winRate >= 55) return 'bg-green-600/60';
  if (winRate >= 45) return 'bg-gray-600/40';
  if (winRate >= 40) return 'bg-orange-600/60';
  return 'bg-red-700/80';
}

function getWinRateText(winRate: number): string {
  if (winRate >= 60) return 'text-green-200';
  if (winRate >= 55) return 'text-green-300';
  if (winRate >= 45) return 'text-gray-200';
  if (winRate >= 40) return 'text-orange-300';
  return 'text-red-300';
}

export function MatchupMatrixChart({ data }: MatchupMatrixChartProps) {
  const { t } = useLanguage();
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [hoveredCol, setHoveredCol] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    entry: MatchupMatrixEntry;
    x: number;
    y: number;
  } | null>(null);

  // Build lookup map: "playerKey|opponentKey" -> entry
  const matrixMap = useMemo(() => {
    const map = new Map<string, MatchupMatrixEntry>();
    if (!data) return map;
    for (const entry of data) {
      map.set(`${entry.playerColorKey}|${entry.opponentColorKey}`, entry);
    }
    return map;
  }, [data]);

  // Translate color key
  const translateColorKey = (colorKey: string) => {
    return colorKey
      .split('/')
      .map((color) => t.statistics[color as keyof typeof t.statistics] || color)
      .join('/');
  };

  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-xl p-4 md:p-6">
        <h3 className="text-lg font-semibold text-white mb-2">
          {t.statistics.matchupMatrix}
        </h3>
        <div className="text-center py-8">
          <Grid3X3 size={48} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-500">{t.statistics.matchupNoData}</p>
          <p className="text-gray-600 text-sm mt-1">{t.statistics.matchupMinMatches}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 md:p-6 xl:w-fit xl:max-w-full">
      <h3 className="text-lg font-semibold text-white mb-2">
        {t.statistics.matchupMatrix}
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        {t.statistics.matchupMatrixDescription}
      </p>

      <div className="overflow-x-auto relative">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              {/* Top-left empty cell */}
              <th className="sticky left-0 z-10 bg-gray-800/90 p-1 min-w-[60px]" />
              {/* Column headers */}
              {BI_COLOR_KEYS.map((colKey) => {
                const colors = colKey.split('/');
                const isHighlighted = hoveredCol === colKey;
                return (
                  <th
                    key={colKey}
                    className={`p-1 transition-colors ${isHighlighted ? 'bg-gray-700/50' : ''}`}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <ColorIcons colors={colors} size="sm" />
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {BI_COLOR_KEYS.map((rowKey) => {
              const rowColors = rowKey.split('/');
              const isRowHighlighted = hoveredRow === rowKey;
              return (
                <tr key={rowKey}>
                  {/* Row header */}
                  <td
                    className={`sticky left-0 z-10 bg-gray-800/90 p-1 transition-colors ${
                      isRowHighlighted ? 'bg-gray-700/50' : ''
                    }`}
                  >
                    <ColorIcons colors={rowColors} size="sm" />
                  </td>
                  {/* Cells */}
                  {BI_COLOR_KEYS.map((colKey) => {
                    const isSelf = rowKey === colKey;
                    const entry = matrixMap.get(`${rowKey}|${colKey}`);
                    const isHighlighted = hoveredRow === rowKey || hoveredCol === colKey;

                    if (isSelf) {
                      return (
                        <td
                          key={colKey}
                          className="p-0.5"
                          onMouseEnter={() => {
                            setHoveredRow(rowKey);
                            setHoveredCol(colKey);
                          }}
                          onMouseLeave={() => {
                            setHoveredRow(null);
                            setHoveredCol(null);
                            setTooltip(null);
                          }}
                        >
                          <div className="w-12 h-10 bg-gray-700/30 rounded flex items-center justify-center">
                            <span className="text-gray-600 text-xs">—</span>
                          </div>
                        </td>
                      );
                    }

                    if (!entry) {
                      return (
                        <td
                          key={colKey}
                          className="p-0.5"
                          onMouseEnter={() => {
                            setHoveredRow(rowKey);
                            setHoveredCol(colKey);
                          }}
                          onMouseLeave={() => {
                            setHoveredRow(null);
                            setHoveredCol(null);
                            setTooltip(null);
                          }}
                        >
                          <div
                            className={`w-12 h-10 rounded flex items-center justify-center transition-colors ${
                              isHighlighted ? 'bg-gray-700/40' : 'bg-gray-800/30'
                            }`}
                          >
                            <span className="text-gray-600 text-xs">-</span>
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={colKey}
                        className="p-0.5 relative"
                        onMouseEnter={(e) => {
                          setHoveredRow(rowKey);
                          setHoveredCol(colKey);
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTooltip({
                            entry,
                            x: rect.left + rect.width / 2,
                            y: rect.top,
                          });
                        }}
                        onMouseLeave={() => {
                          setHoveredRow(null);
                          setHoveredCol(null);
                          setTooltip(null);
                        }}
                      >
                        <div
                          className={`w-12 h-10 rounded flex items-center justify-center cursor-default transition-all ${getWinRateBg(entry.winRate)} ${
                            isHighlighted ? 'ring-1 ring-white/30' : ''
                          }`}
                        >
                          <span className={`text-xs font-semibold ${getWinRateText(entry.winRate)}`}>
                            {entry.winRate}%
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="fixed z-50 pointer-events-none bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg"
            style={{
              left: tooltip.x,
              top: tooltip.y - 8,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <p className="text-white font-medium text-sm mb-1">
              {translateColorKey(tooltip.entry.playerColorKey)} vs {translateColorKey(tooltip.entry.opponentColorKey)}
            </p>
            <p className={`text-sm font-bold ${getWinRateText(tooltip.entry.winRate)}`}>
              {tooltip.entry.winRate}%
            </p>
            <p className="text-xs text-gray-400">
              {tooltip.entry.wins} {t.statistics.matchupWins} / {tooltip.entry.losses} {t.statistics.matchupLosses}
              {' '}({tooltip.entry.total} {t.statistics.matches})
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

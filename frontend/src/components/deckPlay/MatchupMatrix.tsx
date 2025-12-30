import { useMemo } from 'react';
import { ColorIcon } from '../cards/ColorIcon';
import { useLanguage } from '../../i18n/LanguageContext';
import type { MatchupStats, SessionStats as SessionStatsType, DeckPlayMatch } from '../../types/deckPlay.types';

interface MatchupMatrixProps {
  allMatchupsByColors: Record<string, MatchupStats>;
  stats: SessionStatsType;
  matches?: DeckPlayMatch[];
  onColorClick?: (colors: string) => void;
  selectedColors?: string[];
}

export function MatchupMatrix({ allMatchupsByColors, stats, matches, onColorClick, selectedColors }: MatchupMatrixProps) {
  const { t } = useLanguage();

  // Sort matchups by total games (descending)
  const sortedMatchups = useMemo(() =>
    Object.entries(allMatchupsByColors)
      .sort((a, b) => b[1].totalGames - a[1].totalGames),
    [allMatchupsByColors]
  );

  // Calculate best and worst archetype for each color combination
  const archetypesByColor = useMemo(() => {
    if (!matches || matches.length === 0) return {};

    const colorArchetypeStats: Record<string, Record<string, { wins: number; total: number }>> = {};

    matches.forEach(match => {
      const colorKey = match.opponentColors.sort().join('/');
      if (!colorArchetypeStats[colorKey]) {
        colorArchetypeStats[colorKey] = {};
      }

      match.opponentArchetypes.forEach(archetype => {
        if (!colorArchetypeStats[colorKey][archetype]) {
          colorArchetypeStats[colorKey][archetype] = { wins: 0, total: 0 };
        }

        // Count games for this archetype
        match.games.forEach(game => {
          colorArchetypeStats[colorKey][archetype].total++;
          if (game.result === 'WIN') {
            colorArchetypeStats[colorKey][archetype].wins++;
          }
        });
      });
    });

    // Calculate best and worst for each color
    const result: Record<string, { best: { name: string; winRate: number } | null; worst: { name: string; winRate: number } | null }> = {};

    Object.entries(colorArchetypeStats).forEach(([colorKey, archetypes]) => {
      const validArchetypes = Object.entries(archetypes)
        .filter(([, stats]) => stats.total >= 1)
        .map(([name, stats]) => ({
          name,
          winRate: Math.round((stats.wins / stats.total) * 100)
        }))
        .sort((a, b) => b.winRate - a.winRate);

      if (validArchetypes.length === 0) {
        result[colorKey] = { best: null, worst: null };
      } else if (validArchetypes.length === 1) {
        result[colorKey] = { best: validArchetypes[0], worst: null };
      } else {
        result[colorKey] = {
          best: validArchetypes[0],
          worst: validArchetypes[validArchetypes.length - 1]
        };
      }
    });

    return result;
  }, [matches]);

  // Calculate best and worst archetype matchups (minimum 2 games to be considered)
  const archetypeExtremes = useMemo(() => {
    const validArchetypes = Object.entries(stats.matchupsByArchetype)
      .filter(([, matchup]) => matchup.totalGames >= 2)
      .map(([name, matchup]) => ({ name, winRate: matchup.gameWinRate, total: matchup.totalGames }));

    if (validArchetypes.length === 0) return null;

    const sorted = validArchetypes.sort((a, b) => b.winRate - a.winRate);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];

    // Only show if there's meaningful difference or multiple archetypes
    if (sorted.length === 1) return { best, worst: null };
    return { best, worst };
  }, [stats.matchupsByArchetype]);

  // Calculate totals for the footer row
  const totals = useMemo(() => {
    let firstWins = 0, firstTotal = 0;
    let secondWins = 0, secondTotal = 0;
    let totalWins = 0, totalGames = 0;

    Object.values(stats.matchupsByColors).forEach(matchup => {
      firstWins += matchup.wentFirstWins;
      firstTotal += matchup.wentFirstTotal;
      secondWins += matchup.wentSecondWins;
      secondTotal += matchup.wentSecondTotal;
      totalWins += matchup.gameWins;
      totalGames += matchup.totalGames;
    });

    return { firstWins, firstTotal, secondWins, secondTotal, totalWins, totalGames };
  }, [stats.matchupsByColors]);

  // Helper to format cell content and get color
  const formatCell = (wins: number, total: number) => {
    if (total === 0) return { text: '-', color: 'text-gray-500' };
    const rate = Math.round((wins / total) * 100);
    const color = rate >= 60 ? 'text-green-400' : rate >= 40 ? 'text-yellow-400' : 'text-red-400';
    return { text: `${rate}% (${wins}/${total})`, color };
  };

  if (sortedMatchups.length === 0) {
    return null;
  }

  return (
    <div className="sm:bg-gradient-to-br sm:from-gray-800 sm:to-gray-850 sm:rounded-xl sm:p-6 sm:border sm:border-gray-700">
      <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
        {t.deckPlay.matchupMatrix}
      </h4>

      {/* Desktop Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-gray-400 font-medium">
                {t.deckPlay.matchupsByColors}
              </th>
              <th className="text-center py-3 px-4 text-blue-400 font-medium whitespace-nowrap">
                {t.deckPlay.matrixFirst}
              </th>
              <th className="text-center py-3 px-4 text-orange-400 font-medium whitespace-nowrap">
                {t.deckPlay.matrixSecond}
              </th>
              <th className="text-center py-3 px-4 text-gray-300 font-medium">
                {t.deckPlay.matrixTotal}
              </th>
              {matches && matches.length > 0 && (
                <th className="text-center py-3 px-4 text-gray-400 font-medium whitespace-nowrap">
                  {t.deckPlay.matchupsByArchetype}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sortedMatchups.map(([colors]) => {
              const colorArray = colors.split('/');
              const matchup = stats.matchupsByColors[colors] || {
                wentFirstWins: 0, wentFirstTotal: 0, wentFirstWinRate: 0,
                wentSecondWins: 0, wentSecondTotal: 0, wentSecondWinRate: 0,
                gameWins: 0, totalGames: 0, gameWinRate: 0
              };
              const hasData = matchup.totalGames > 0;

              const first = formatCell(matchup.wentFirstWins, matchup.wentFirstTotal);
              const second = formatCell(matchup.wentSecondWins, matchup.wentSecondTotal);
              const total = formatCell(matchup.gameWins, matchup.totalGames);
              const isSelected = selectedColors?.includes(colors);
              const colorArchetypes = archetypesByColor[colors];

              return (
                <tr
                  key={colors}
                  onClick={() => onColorClick?.(colors)}
                  className={`border-b border-gray-800 transition-all ${
                    onColorClick ? 'cursor-pointer hover:bg-gray-800/50' : ''
                  } ${isSelected ? 'bg-purple-900/30 border-purple-500/50' : ''} ${!hasData ? 'opacity-50' : ''}`}
                >
                  <td className="py-3 px-4">
                    <div className={`flex items-center gap-1.5 ${!hasData ? 'opacity-60' : ''}`}>
                      {colorArray.map(color => (
                        <ColorIcon key={color} color={color} size="sm" />
                      ))}
                    </div>
                  </td>
                  <td className={`text-center py-3 px-4 font-mono text-sm ${first.color}`}>
                    {first.text}
                  </td>
                  <td className={`text-center py-3 px-4 font-mono text-sm ${second.color}`}>
                    {second.text}
                  </td>
                  <td className={`text-center py-3 px-4 font-mono text-sm font-medium ${total.color}`}>
                    {total.text}
                  </td>
                  {matches && matches.length > 0 && (
                    <td className="text-center py-3 px-4 text-xs">
                      {colorArchetypes ? (
                        <div className="flex items-center justify-center gap-3">
                          {colorArchetypes.best && colorArchetypes.worst &&
                           colorArchetypes.best.name !== colorArchetypes.worst.name &&
                           colorArchetypes.best.winRate === colorArchetypes.worst.winRate ? (
                            // Same winrate - show both in orange with = icon
                            <>
                              <span className="text-orange-400">
                                <span className="mr-1">=</span>
                                <span className="font-medium">{colorArchetypes.best.name}</span>
                                <span className="ml-1">{colorArchetypes.best.winRate}%</span>
                              </span>
                              <span className="text-orange-400">
                                <span className="mr-1">=</span>
                                <span className="font-medium">{colorArchetypes.worst.name}</span>
                                <span className="ml-1">{colorArchetypes.worst.winRate}%</span>
                              </span>
                            </>
                          ) : (
                            // Different winrates - show best in green, worst in red
                            <>
                              {colorArchetypes.best && (
                                <span className="text-green-400">
                                  <span className="mr-1">↑</span>
                                  <span className="font-medium">{colorArchetypes.best.name}</span>
                                  <span className="ml-1">{colorArchetypes.best.winRate}%</span>
                                </span>
                              )}
                              {colorArchetypes.worst && colorArchetypes.best?.name !== colorArchetypes.worst?.name && (
                                <span className="text-red-400">
                                  <span className="mr-1">↓</span>
                                  <span className="font-medium">{colorArchetypes.worst.name}</span>
                                  <span className="ml-1">{colorArchetypes.worst.winRate}%</span>
                                </span>
                              )}
                            </>
                          )}
                          {!colorArchetypes.best && <span className="text-gray-500">-</span>}
                        </div>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-600 bg-gray-800/30">
              <td className="py-3 px-4 text-gray-300 font-semibold">{t.deckPlay.matrixTotal}</td>
              <td className={`text-center py-3 px-4 font-mono text-sm font-semibold ${
                formatCell(totals.firstWins, totals.firstTotal).color
              }`}>
                {formatCell(totals.firstWins, totals.firstTotal).text}
              </td>
              <td className={`text-center py-3 px-4 font-mono text-sm font-semibold ${
                formatCell(totals.secondWins, totals.secondTotal).color
              }`}>
                {formatCell(totals.secondWins, totals.secondTotal).text}
              </td>
              <td className={`text-center py-3 px-4 font-mono text-sm font-bold ${
                formatCell(totals.totalWins, totals.totalGames).color
              }`}>
                {formatCell(totals.totalWins, totals.totalGames).text}
              </td>
              {matches && matches.length > 0 && (
                <td className="text-center py-3 px-4 text-xs">
                  {archetypeExtremes ? (
                    <div className="flex items-center justify-center gap-3">
                      {archetypeExtremes.best && archetypeExtremes.worst &&
                       archetypeExtremes.best.name !== archetypeExtremes.worst.name &&
                       archetypeExtremes.best.winRate === archetypeExtremes.worst.winRate ? (
                        // Same winrate - show both in orange with = icon
                        <>
                          <span className="text-orange-400 font-semibold">
                            <span className="mr-1">=</span>
                            <span>{archetypeExtremes.best.name}</span>
                            <span className="ml-1">{archetypeExtremes.best.winRate}%</span>
                          </span>
                          <span className="text-orange-400 font-semibold">
                            <span className="mr-1">=</span>
                            <span>{archetypeExtremes.worst.name}</span>
                            <span className="ml-1">{archetypeExtremes.worst.winRate}%</span>
                          </span>
                        </>
                      ) : (
                        // Different winrates - show best in green, worst in red
                        <>
                          {archetypeExtremes.best && (
                            <span className="text-green-400 font-semibold">
                              <span className="mr-1">↑</span>
                              <span>{archetypeExtremes.best.name}</span>
                              <span className="ml-1">{archetypeExtremes.best.winRate}%</span>
                            </span>
                          )}
                          {archetypeExtremes.worst && archetypeExtremes.best?.name !== archetypeExtremes.worst?.name && (
                            <span className="text-red-400 font-semibold">
                              <span className="mr-1">↓</span>
                              <span>{archetypeExtremes.worst.name}</span>
                              <span className="ml-1">{archetypeExtremes.worst.winRate}%</span>
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-500">-</span>
                  )}
                </td>
              )}
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="sm:hidden space-y-2">
        {sortedMatchups.map(([colors]) => {
          const colorArray = colors.split('/');
          const matchup = stats.matchupsByColors[colors] || {
            wentFirstWins: 0, wentFirstTotal: 0, wentFirstWinRate: 0,
            wentSecondWins: 0, wentSecondTotal: 0, wentSecondWinRate: 0,
            gameWins: 0, totalGames: 0, gameWinRate: 0
          };
          const hasData = matchup.totalGames > 0;

          const first = formatCell(matchup.wentFirstWins, matchup.wentFirstTotal);
          const second = formatCell(matchup.wentSecondWins, matchup.wentSecondTotal);
          const total = formatCell(matchup.gameWins, matchup.totalGames);
          const isSelected = selectedColors?.includes(colors);
          const colorArchetypes = archetypesByColor[colors];

          return (
            <button
              key={colors}
              onClick={() => onColorClick?.(colors)}
              className={`w-full text-left bg-gray-900/50 rounded-lg p-3 border transition-all ${
                isSelected
                  ? 'border-purple-500 ring-1 ring-purple-500/50'
                  : 'border-gray-700/50 hover:border-purple-500/30'
              } ${onColorClick ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`flex items-center gap-1 ${!hasData ? 'opacity-60' : ''}`}>
                  {colorArray.map(c => <ColorIcon key={c} color={c} size="sm" />)}
                </div>
                <span className={`font-bold font-mono ${total.color}`}>
                  {total.text}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-blue-400">
                  {t.deckPlay.matrixFirst}: <span className={`font-mono ${first.color}`}>{first.text}</span>
                </span>
                <span className="text-orange-400">
                  {t.deckPlay.matrixSecond}: <span className={`font-mono ${second.color}`}>{second.text}</span>
                </span>
              </div>
              {colorArchetypes && (colorArchetypes.best || colorArchetypes.worst) && (
                <div className="flex justify-between text-xs mt-2 pt-2 border-t border-gray-700/50">
                  {colorArchetypes.best && colorArchetypes.worst &&
                   colorArchetypes.best.name !== colorArchetypes.worst.name &&
                   colorArchetypes.best.winRate === colorArchetypes.worst.winRate ? (
                    // Same winrate - show both in orange with = icon
                    <>
                      <span className="text-orange-400">
                        <span className="mr-1">=</span>
                        <span className="font-medium">{colorArchetypes.best.name}</span>
                        <span className="ml-1">{colorArchetypes.best.winRate}%</span>
                      </span>
                      <span className="text-orange-400">
                        <span className="mr-1">=</span>
                        <span className="font-medium">{colorArchetypes.worst.name}</span>
                        <span className="ml-1">{colorArchetypes.worst.winRate}%</span>
                      </span>
                    </>
                  ) : (
                    // Different winrates - show best in green, worst in red
                    <>
                      {colorArchetypes.best && (
                        <span className="text-green-400">
                          <span className="mr-1">↑</span>
                          <span className="font-medium">{colorArchetypes.best.name}</span>
                          <span className="ml-1">{colorArchetypes.best.winRate}%</span>
                        </span>
                      )}
                      {colorArchetypes.worst && colorArchetypes.best?.name !== colorArchetypes.worst?.name && (
                        <span className="text-red-400">
                          <span className="mr-1">↓</span>
                          <span className="font-medium">{colorArchetypes.worst.name}</span>
                          <span className="ml-1">{colorArchetypes.worst.winRate}%</span>
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Mobile Total */}
        <div className="bg-gray-800/50 rounded-lg p-3 border-2 border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-gray-300">{t.deckPlay.matrixTotal}</span>
            <span className={`font-bold font-mono ${formatCell(totals.totalWins, totals.totalGames).color}`}>
              {formatCell(totals.totalWins, totals.totalGames).text}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-blue-400">
              {t.deckPlay.matrixFirst}: <span className={`font-mono ${formatCell(totals.firstWins, totals.firstTotal).color}`}>
                {formatCell(totals.firstWins, totals.firstTotal).text}
              </span>
            </span>
            <span className="text-orange-400">
              {t.deckPlay.matrixSecond}: <span className={`font-mono ${formatCell(totals.secondWins, totals.secondTotal).color}`}>
                {formatCell(totals.secondWins, totals.secondTotal).text}
              </span>
            </span>
          </div>
          {/* Best/Worst Archetype in Total */}
          {archetypeExtremes && (
            <div className="flex justify-between text-xs mt-2 pt-2 border-t border-gray-700/50">
              {archetypeExtremes.best && archetypeExtremes.worst &&
               archetypeExtremes.best.name !== archetypeExtremes.worst.name &&
               archetypeExtremes.best.winRate === archetypeExtremes.worst.winRate ? (
                // Same winrate - show both in orange with = icon
                <>
                  <span className="text-orange-400 font-medium">
                    <span className="mr-1">=</span>
                    <span>{archetypeExtremes.best.name}</span>
                    <span className="ml-1">{archetypeExtremes.best.winRate}%</span>
                  </span>
                  <span className="text-orange-400 font-medium">
                    <span className="mr-1">=</span>
                    <span>{archetypeExtremes.worst.name}</span>
                    <span className="ml-1">{archetypeExtremes.worst.winRate}%</span>
                  </span>
                </>
              ) : (
                // Different winrates - show best in green, worst in red
                <>
                  {archetypeExtremes.best && (
                    <span className="text-green-400 font-medium">
                      <span className="mr-1">↑</span>
                      <span>{archetypeExtremes.best.name}</span>
                      <span className="ml-1">{archetypeExtremes.best.winRate}%</span>
                    </span>
                  )}
                  {archetypeExtremes.worst && archetypeExtremes.best?.name !== archetypeExtremes.worst?.name && (
                    <span className="text-red-400 font-medium">
                      <span className="mr-1">↓</span>
                      <span>{archetypeExtremes.worst.name}</span>
                      <span className="ml-1">{archetypeExtremes.worst.winRate}%</span>
                    </span>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

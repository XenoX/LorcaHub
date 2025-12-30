import { ColorIcon } from '../cards/ColorIcon';
import { useLanguage } from '../../i18n/LanguageContext';
import type { SessionStats as SessionStatsType, DeckPlayMatch } from '../../types/deckPlay.types';
import type { MatchFilters } from './SessionDetail';
import { MatchupMatrix } from './MatchupMatrix';

interface SessionStatsProps {
  stats: SessionStatsType;
  allStats?: SessionStatsType;
  filters?: MatchFilters;
  onFilterChange?: (filterType: keyof MatchFilters, value: string | null) => void;
  maxColorsPerRow?: number;
  matches?: DeckPlayMatch[];
}

export function SessionStats({ stats, allStats, filters, onFilterChange, maxColorsPerRow, matches }: SessionStatsProps) {
  // Use allStats for showing all available options, fall back to stats if not provided
  const displayStats = allStats || stats;
  const { t } = useLanguage();

  const matchWinRateColor =
    stats.matchWinRate >= 60
      ? 'text-emerald'
      : stats.matchWinRate >= 40
      ? 'text-amber'
      : 'text-ruby';

  const gameWinRateColor =
    stats.gameWinRate >= 60
      ? 'text-emerald'
      : stats.gameWinRate >= 40
      ? 'text-amber'
      : 'text-ruby';

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="sm:bg-gradient-to-br sm:from-gray-800 sm:to-gray-850 sm:rounded-xl sm:p-6 sm:border sm:border-gray-700">
        <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          {t.deckPlay.stats}
        </h4>
        {/* Match Stats */}
        <div className="mb-4">
          <h5 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">{t.deckPlay.matchStats}</h5>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-gradient-to-br from-gray-900/80 to-gray-900/40 rounded-xl p-4 border border-gray-700/50 shadow-inner">
              <div className="text-2xl font-bold text-white mb-1">{stats.totalMatches}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.totalMatches}</div>
            </div>
            <div className="bg-gradient-to-br from-emerald/15 to-emerald/5 rounded-xl p-4 border border-emerald/30 shadow-inner hover:border-emerald/50 transition-all">
              <div className="text-2xl font-bold text-emerald mb-1">{stats.matchWins}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.wins}</div>
            </div>
            <div className="bg-gradient-to-br from-ruby/15 to-ruby/5 rounded-xl p-4 border border-ruby/30 shadow-inner hover:border-ruby/50 transition-all">
              <div className="text-2xl font-bold text-ruby mb-1">{stats.matchLosses}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.losses}</div>
            </div>
            <div className="bg-gradient-to-br from-steel/15 to-steel/5 rounded-xl p-4 border border-steel/30 shadow-inner hover:border-steel/50 transition-all">
              <div className="text-2xl font-bold text-steel mb-1">{stats.matchDraws}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.draws}</div>
            </div>
            <div className="bg-gradient-to-br from-amethyst/15 to-amethyst/5 rounded-xl p-4 border border-amethyst/30 shadow-inner hover:border-amethyst/50 transition-all">
              <div className={`text-2xl font-bold mb-1 ${matchWinRateColor}`}>
                {stats.matchWinRate}%
              </div>
              <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.winRate}</div>
            </div>
          </div>
        </div>

        {/* Game Stats */}
        {stats.totalGames > 0 && (
          <div>
            <h5 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">{t.deckPlay.gameStats}</h5>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-900/40 rounded-xl p-4 border border-gray-700/50 shadow-inner">
                <div className="text-2xl font-bold text-white mb-1">{stats.totalGames}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.totalGames}</div>
              </div>
              <div className="bg-gradient-to-br from-emerald/15 to-emerald/5 rounded-xl p-4 border border-emerald/30 shadow-inner hover:border-emerald/50 transition-all">
                <div className="text-2xl font-bold text-emerald mb-1">{stats.gameWins}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.wins}</div>
              </div>
              <div className="bg-gradient-to-br from-ruby/15 to-ruby/5 rounded-xl p-4 border border-ruby/30 shadow-inner hover:border-ruby/50 transition-all">
                <div className="text-2xl font-bold text-ruby mb-1">{stats.gameLosses}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.losses}</div>
              </div>
              <div className="bg-gradient-to-br from-steel/15 to-steel/5 rounded-xl p-4 border border-steel/30 shadow-inner hover:border-steel/50 transition-all">
                <div className="text-2xl font-bold text-steel mb-1">{stats.gameDraws}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.draws}</div>
              </div>
              <div className="bg-gradient-to-br from-amethyst/15 to-amethyst/5 rounded-xl p-4 border border-amethyst/30 shadow-inner hover:border-amethyst/50 transition-all">
                <div className={`text-2xl font-bold mb-1 ${gameWinRateColor}`}>
                  {stats.gameWinRate}%
                </div>
                <div className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t.deckPlay.winRate}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Matchup Matrix */}
      {Object.keys(displayStats.matchupsByColors).length > 0 && (
        <MatchupMatrix
          allMatchupsByColors={displayStats.matchupsByColors}
          stats={stats}
          matches={matches}
          onColorClick={(colors) => onFilterChange?.('colors', colors)}
          selectedColors={filters?.colors}
        />
      )}

      {/* By Format, Turn Order, and Archetypes (at 2xl) - Side by side on desktop */}
      {((displayStats.byFormat.BO1.wins + displayStats.byFormat.BO1.losses + displayStats.byFormat.BO1.draws > 0 ||
        displayStats.byFormat.BO3.wins + displayStats.byFormat.BO3.losses + displayStats.byFormat.BO3.draws > 0 ||
        displayStats.byFormat.BO5.wins + displayStats.byFormat.BO5.losses + displayStats.byFormat.BO5.draws > 0) ||
        (displayStats.byTurnOrder.first.total > 0 || displayStats.byTurnOrder.second.total > 0)) && (
        <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 ${Object.keys(displayStats.matchupsByArchetype).length > 0 ? '2xl:grid-cols-3' : ''}`}>
          {/* By Format */}
          {(displayStats.byFormat.BO1.wins + displayStats.byFormat.BO1.losses + displayStats.byFormat.BO1.draws > 0 ||
            displayStats.byFormat.BO3.wins + displayStats.byFormat.BO3.losses + displayStats.byFormat.BO3.draws > 0 ||
            displayStats.byFormat.BO5.wins + displayStats.byFormat.BO5.losses + displayStats.byFormat.BO5.draws > 0) && (
            <div className="sm:bg-gradient-to-br sm:from-gray-800 sm:to-gray-850 sm:rounded-xl sm:p-6 sm:border sm:border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                {t.deckPlay.byFormat}
              </h4>
              <div className="space-y-3">
                {(['BO1', 'BO3', 'BO5'] as const).map((format) => {
                  // Check if this format exists in all data
                  const allFormatStats = displayStats.byFormat[format];
                  const allTotal = allFormatStats.wins + allFormatStats.losses + allFormatStats.draws;
                  if (allTotal === 0) return null;

                  // Get filtered stats for display
                  const formatStats = stats.byFormat[format];
                  const total = formatStats.wins + formatStats.losses + formatStats.draws;
                  const hasData = total > 0;

                  const winRate = total > 0 ? Math.round((formatStats.wins / total) * 100) : 0;
                  const winRateColor = !hasData ? 'text-gray-500' : winRate >= 60 ? 'text-green-400' : winRate >= 40 ? 'text-yellow-400' : 'text-red-400';
                  const isSelected = filters?.formats.includes(format);

                  return (
                    <button
                      key={format}
                      onClick={() => onFilterChange?.('formats', format)}
                      className={`w-full text-left bg-gray-900/50 rounded-lg p-4 border transition-all ${
                        isSelected
                          ? 'border-purple-500 ring-1 ring-purple-500/50'
                          : 'border-gray-700/50 hover:border-purple-500/30'
                      } ${onFilterChange ? 'cursor-pointer' : ''}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-lg font-bold text-white">{format}</div>
                        <div className={`text-xl font-bold ${winRateColor}`}>{winRate}%</div>
                      </div>
                      <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
                        <div
                          className={`h-full transition-all duration-500 ${
                            winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                            winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                            'bg-gradient-to-r from-red-500 to-red-400'
                          }`}
                          style={{ width: `${winRate}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                          <span className="text-green-400 font-semibold">{formatStats.wins}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                          <span className="text-red-400 font-semibold">{formatStats.losses}</span>
                        </div>
                        {formatStats.draws > 0 && (
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <span className="text-gray-400 font-semibold">{formatStats.draws}</span>
                          </div>
                        )}
                      </div>
                      {/* Went first win rate */}
                      {formatStats.wentFirstTotal > 0 && (
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-700/30">
                          <span className="text-xs text-blue-400/80">{t.deckPlay.onThePlay}</span>
                          <span className={`text-xs font-semibold ${
                            formatStats.wentFirstWinRate >= 60 ? 'text-green-400' :
                            formatStats.wentFirstWinRate >= 40 ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {formatStats.wentFirstWinRate}%
                          </span>
                        </div>
                      )}
                      {/* Went second win rate */}
                      {formatStats.wentSecondTotal > 0 && (
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-orange-400/80">{t.deckPlay.onTheDraw}</span>
                          <span className={`text-xs font-semibold ${
                            formatStats.wentSecondWinRate >= 60 ? 'text-green-400' :
                            formatStats.wentSecondWinRate >= 40 ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>
                            {formatStats.wentSecondWinRate}%
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* By Turn Order */}
          {(displayStats.byTurnOrder.first.total > 0 || displayStats.byTurnOrder.second.total > 0) && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {t.deckPlay.turnOrder}
              </h4>
              <div className="space-y-3">
                {/* Went First */}
                {displayStats.byTurnOrder.first.total > 0 && (() => {
                  const hasData = stats.byTurnOrder.first.total > 0;
                  const winRate = hasData ? stats.byTurnOrder.first.winRate : 0;
                  const winRateColor = !hasData ? 'text-gray-500' : winRate >= 60 ? 'text-green-400' : winRate >= 40 ? 'text-yellow-400' : 'text-red-400';
                  const isSelected = filters?.turnOrder === 'first';

                  return (
                    <button
                      onClick={() => onFilterChange?.('turnOrder', 'first')}
                      className={`w-full text-left bg-gray-900/50 rounded-lg p-4 border transition-all ${
                        isSelected
                          ? 'border-purple-500 ring-1 ring-purple-500/50'
                          : 'border-blue-600/30 hover:border-purple-500/30'
                      } ${onFilterChange ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className={`text-lg font-bold ${hasData ? 'text-blue-400' : 'text-gray-500'}`}>{t.deckPlay.wentFirst}</div>
                        <div className={`text-xl font-bold ${winRateColor}`}>
                          {winRate}%
                        </div>
                      </div>
                      <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
                        <div
                          className={`h-full transition-all duration-500 ${
                            !hasData ? 'bg-gray-600' :
                            winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                            winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                            'bg-gradient-to-r from-red-500 to-red-400'
                          }`}
                          style={{ width: `${winRate}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-green-400' : 'text-gray-500'}`}>{stats.byTurnOrder.first.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-red-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-red-400' : 'text-gray-500'}`}>{stats.byTurnOrder.first.losses}</span>
                          </div>
                          {(hasData ? stats.byTurnOrder.first.draws : displayStats.byTurnOrder.first.draws) > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{stats.byTurnOrder.first.draws}</span>
                            </div>
                          )}
                        </div>
                        <span className="text-gray-500">{stats.byTurnOrder.first.total} {t.deckPlay.games}</span>
                      </div>
                    </button>
                  );
                })()}

                {/* Went Second */}
                {displayStats.byTurnOrder.second.total > 0 && (() => {
                  const hasData = stats.byTurnOrder.second.total > 0;
                  const winRate = hasData ? stats.byTurnOrder.second.winRate : 0;
                  const winRateColor = !hasData ? 'text-gray-500' : winRate >= 60 ? 'text-green-400' : winRate >= 40 ? 'text-yellow-400' : 'text-red-400';
                  const isSelected = filters?.turnOrder === 'second';

                  return (
                    <button
                      onClick={() => onFilterChange?.('turnOrder', 'second')}
                      className={`w-full text-left bg-gray-900/50 rounded-lg p-4 border transition-all ${
                        isSelected
                          ? 'border-purple-500 ring-1 ring-purple-500/50'
                          : 'border-orange-600/30 hover:border-purple-500/30'
                      } ${onFilterChange ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className={`text-lg font-bold ${hasData ? 'text-orange-400' : 'text-gray-500'}`}>{t.deckPlay.wentSecond}</div>
                        <div className={`text-xl font-bold ${winRateColor}`}>
                          {winRate}%
                        </div>
                      </div>
                      <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
                        <div
                          className={`h-full transition-all duration-500 ${
                            !hasData ? 'bg-gray-600' :
                            winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                            winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                            'bg-gradient-to-r from-red-500 to-red-400'
                          }`}
                          style={{ width: `${winRate}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-green-400' : 'text-gray-500'}`}>{stats.byTurnOrder.second.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-red-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-red-400' : 'text-gray-500'}`}>{stats.byTurnOrder.second.losses}</span>
                          </div>
                          {(hasData ? stats.byTurnOrder.second.draws : displayStats.byTurnOrder.second.draws) > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{stats.byTurnOrder.second.draws}</span>
                            </div>
                          )}
                        </div>
                        <span className="text-gray-500">{stats.byTurnOrder.second.total} {t.deckPlay.games}</span>
                      </div>
                    </button>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Matchups by Archetype - Only visible at 2xl in this grid */}
          {Object.keys(displayStats.matchupsByArchetype).length > 0 && (
            <div className="hidden 2xl:block bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                {t.deckPlay.matchupsByArchetype}
              </h4>
              <div className="space-y-2">
                {Object.entries(displayStats.matchupsByArchetype)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([archetype, allMatchup]) => {
                    const matchup = stats.matchupsByArchetype[archetype] || { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0, gameWins: 0, gameLosses: 0, gameDraws: 0, totalGames: 0, gameWinRate: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 };
                    const hasData = matchup.total > 0;
                    const winRateColor = !hasData ? 'text-gray-500' : matchup.winRate >= 60 ? 'text-green-400' : matchup.winRate >= 40 ? 'text-yellow-400' : 'text-red-400';
                    const isSelected = filters?.archetypes.includes(archetype);

                    return (
                      <button
                        key={archetype}
                        onClick={() => onFilterChange?.('archetypes', archetype)}
                        className={`w-full text-left bg-gray-900/50 rounded-lg p-3 border transition-all ${
                          isSelected ? 'border-purple-500 ring-1 ring-purple-500/50' : 'border-gray-700/50 hover:border-purple-500/30'
                        } ${onFilterChange ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className={`text-sm font-semibold ${hasData ? 'text-white' : 'text-gray-500'}`}>{archetype}</div>
                            <div className="text-xs text-gray-400">{matchup.total} {t.deckPlay.matches}</div>
                          </div>
                          <div className={`text-lg font-bold ${winRateColor}`}>{matchup.winRate}%</div>
                        </div>
                        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-2">
                          <div
                            className={`h-full transition-all duration-500 ${
                              !hasData ? 'bg-gray-600' :
                              matchup.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                              matchup.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                              'bg-gradient-to-r from-red-500 to-red-400'
                            }`}
                            style={{ width: `${matchup.winRate}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-green-400' : 'text-gray-500'}`}>{matchup.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-red-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-red-400' : 'text-gray-500'}`}>{matchup.losses}</span>
                          </div>
                          {(hasData ? matchup.draws : allMatchup.draws) > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{matchup.draws}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Matchups by Colors (full width at 2xl) and Archetype (hidden at 2xl) */}
      {(Object.keys(displayStats.matchupsByColors).length > 0 || Object.keys(displayStats.matchupsByArchetype).length > 0) && (
        <div className={Object.keys(displayStats.matchupsByArchetype).length > 0 ? "grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-1 gap-6" : ""}>
          {/* Matchups by Colors */}
          {Object.keys(displayStats.matchupsByColors).length > 0 && (
            <div className="sm:bg-gradient-to-br sm:from-gray-800 sm:to-gray-850 sm:rounded-xl sm:p-6 sm:border sm:border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                {t.deckPlay.matchupsByColors}
              </h4>
              <div className={
                maxColorsPerRow === 4
                  ? "grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-4 gap-2"
                  : Object.keys(displayStats.matchupsByArchetype).length > 0
                  ? "grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-2"
                  : "grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2"
              }>
                {Object.entries(displayStats.matchupsByColors)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([colors, allMatchup]) => {
                    const colorArray = colors.split('/');
                    // Get filtered stats for this color matchup
                    const matchup = stats.matchupsByColors[colors] || { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0, gameWins: 0, gameLosses: 0, gameDraws: 0, totalGames: 0, gameWinRate: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 };
                    const hasData = matchup.total > 0;

                    const winRateColor = !hasData ? 'text-gray-500' :
                      matchup.winRate >= 60
                        ? 'text-green-400'
                        : matchup.winRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const gameWinRateColor = !hasData ? 'text-gray-500' :
                      matchup.gameWinRate >= 60
                        ? 'text-green-400'
                        : matchup.gameWinRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const isSelected = filters?.colors.includes(colors);

                    return (
                      <button
                        key={colors}
                        onClick={() => onFilterChange?.('colors', colors)}
                        className={`w-full text-left bg-gray-900/50 rounded-lg p-3 border transition-all ${
                          isSelected
                            ? 'border-purple-500 ring-1 ring-purple-500/50'
                            : 'border-gray-700/50 hover:border-purple-500/30'
                        } ${onFilterChange ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className={`flex items-center gap-1 ${!hasData ? 'opacity-60' : ''}`}>
                              {colorArray.map((color) => (
                                <ColorIcon key={color} color={color} size="md" />
                              ))}
                            </div>
                            <div className="text-xs text-gray-400">
                              {matchup.total} {t.deckPlay.matches}
                            </div>
                          </div>
                          <div className={`text-lg font-bold ${winRateColor}`}>
                            {matchup.winRate}%
                          </div>
                        </div>
                        {/* Match win rate bar */}
                        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-2">
                          <div
                            className={`h-full transition-all duration-500 ${
                              !hasData ? 'bg-gray-600' :
                              matchup.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                              matchup.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                              'bg-gradient-to-r from-red-500 to-red-400'
                            }`}
                            style={{ width: `${matchup.winRate}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs mb-2">
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-green-400' : 'text-gray-500'}`}>{matchup.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-red-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-red-400' : 'text-gray-500'}`}>{matchup.losses}</span>
                          </div>
                          {(hasData ? matchup.draws : allMatchup.draws) > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{matchup.draws}</span>
                            </div>
                          )}
                        </div>
                        {/* Game win rate bar */}
                        {(hasData ? matchup.totalGames : allMatchup.totalGames) > 0 && (
                          <div className="pt-2 border-t border-gray-700/50">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-500">{t.deckPlay.games}</span>
                              <span className={`text-xs font-semibold ${gameWinRateColor}`}>
                                {matchup.gameWinRate}%
                              </span>
                            </div>
                            <div className="h-1 bg-gray-700 rounded-full overflow-hidden mb-1">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  !hasData ? 'bg-gray-600' :
                                  matchup.gameWinRate >= 60 ? 'bg-gradient-to-r from-green-500/70 to-green-400/70' :
                                  matchup.gameWinRate >= 40 ? 'bg-gradient-to-r from-yellow-500/70 to-yellow-400/70' :
                                  'bg-gradient-to-r from-red-500/70 to-red-400/70'
                                }`}
                                style={{ width: `${matchup.gameWinRate}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className={hasData ? 'text-green-400' : 'text-gray-500'}>{matchup.gameWins}</span>
                              <span className="text-gray-500">-</span>
                              <span className={hasData ? 'text-red-400' : 'text-gray-500'}>{matchup.gameLosses}</span>
                              {(hasData ? matchup.gameDraws : allMatchup.gameDraws) > 0 && (
                                <>
                                  <span className="text-gray-500">-</span>
                                  <span className="text-gray-400">{matchup.gameDraws}</span>
                                </>
                              )}
                            </div>
                            {/* Went first win rate */}
                            {(hasData ? matchup.wentFirstTotal : allMatchup.wentFirstTotal) > 0 && (
                              <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-gray-700/30">
                                <span className="text-xs text-blue-400/80">{t.deckPlay.onThePlay}</span>
                                <span className={`text-xs font-semibold ${
                                  !hasData || matchup.wentFirstTotal === 0 ? 'text-gray-500' :
                                  matchup.wentFirstWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentFirstWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentFirstWinRate}%
                                </span>
                              </div>
                            )}
                            {/* Went second win rate */}
                            {(hasData ? matchup.wentSecondTotal : allMatchup.wentSecondTotal) > 0 && (
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-xs text-orange-400/80">{t.deckPlay.onTheDraw}</span>
                                <span className={`text-xs font-semibold ${
                                  !hasData || matchup.wentSecondTotal === 0 ? 'text-gray-500' :
                                  matchup.wentSecondWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentSecondWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentSecondWinRate}%
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Matchups by Archetype - Hidden at 2xl (shown in Format/TurnOrder grid instead) */}
          {Object.keys(displayStats.matchupsByArchetype).length > 0 && (
            <div className="2xl:hidden bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                {t.deckPlay.matchupsByArchetype}
              </h4>
              <div className={
                Object.keys(displayStats.matchupsByArchetype).length >= 4
                  ? maxColorsPerRow === 4
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2"
                    : "grid grid-cols-1 sm:grid-cols-2 gap-2"
                  : "space-y-2"
              }>
                {Object.entries(displayStats.matchupsByArchetype)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([archetype, allMatchup]) => {
                    // Get filtered stats for this archetype
                    const matchup = stats.matchupsByArchetype[archetype] || { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0, gameWins: 0, gameLosses: 0, gameDraws: 0, totalGames: 0, gameWinRate: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 };
                    const hasData = matchup.total > 0;

                    const winRateColor = !hasData ? 'text-gray-500' :
                      matchup.winRate >= 60
                        ? 'text-green-400'
                        : matchup.winRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const gameWinRateColor = !hasData ? 'text-gray-500' :
                      matchup.gameWinRate >= 60
                        ? 'text-green-400'
                        : matchup.gameWinRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const isSelected = filters?.archetypes.includes(archetype);

                    return (
                      <button
                        key={archetype}
                        onClick={() => onFilterChange?.('archetypes', archetype)}
                        className={`w-full text-left bg-gray-900/50 rounded-lg p-3 border transition-all ${
                          isSelected
                            ? 'border-purple-500 ring-1 ring-purple-500/50'
                            : 'border-gray-700/50 hover:border-purple-500/30'
                        } ${onFilterChange ? 'cursor-pointer' : ''} ${!hasData ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className={`text-sm font-semibold ${hasData ? 'text-white' : 'text-gray-500'}`}>{archetype}</div>
                            <div className="text-xs text-gray-400">
                              {matchup.total} {t.deckPlay.matches}
                            </div>
                          </div>
                          <div className={`text-lg font-bold ${winRateColor}`}>
                            {matchup.winRate}%
                          </div>
                        </div>
                        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-2">
                          <div
                            className={`h-full transition-all duration-500 ${
                              !hasData ? 'bg-gray-600' :
                              matchup.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                              matchup.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                              'bg-gradient-to-r from-red-500 to-red-400'
                            }`}
                            style={{ width: `${matchup.winRate}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs mb-2">
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-green-400' : 'text-gray-500'}`}>{matchup.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-red-400' : 'bg-gray-500'}`}></div>
                            <span className={`font-semibold ${hasData ? 'text-red-400' : 'text-gray-500'}`}>{matchup.losses}</span>
                          </div>
                          {(hasData ? matchup.draws : allMatchup.draws) > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{matchup.draws}</span>
                            </div>
                          )}
                        </div>
                        {/* Game win rate bar */}
                        {(hasData ? matchup.totalGames : allMatchup.totalGames) > 0 && (
                          <div className="pt-2 border-t border-gray-700/50">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-500">{t.deckPlay.games}</span>
                              <span className={`text-xs font-semibold ${gameWinRateColor}`}>
                                {matchup.gameWinRate}%
                              </span>
                            </div>
                            <div className="h-1 bg-gray-700 rounded-full overflow-hidden mb-1">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  !hasData ? 'bg-gray-600' :
                                  matchup.gameWinRate >= 60 ? 'bg-gradient-to-r from-green-500/70 to-green-400/70' :
                                  matchup.gameWinRate >= 40 ? 'bg-gradient-to-r from-yellow-500/70 to-yellow-400/70' :
                                  'bg-gradient-to-r from-red-500/70 to-red-400/70'
                                }`}
                                style={{ width: `${matchup.gameWinRate}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className={hasData ? 'text-green-400' : 'text-gray-500'}>{matchup.gameWins}</span>
                              <span className="text-gray-500">-</span>
                              <span className={hasData ? 'text-red-400' : 'text-gray-500'}>{matchup.gameLosses}</span>
                              {(hasData ? matchup.gameDraws : allMatchup.gameDraws) > 0 && (
                                <>
                                  <span className="text-gray-500">-</span>
                                  <span className="text-gray-400">{matchup.gameDraws}</span>
                                </>
                              )}
                            </div>
                            {/* Went first win rate */}
                            {(hasData ? matchup.wentFirstTotal : allMatchup.wentFirstTotal) > 0 && (
                              <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-gray-700/30">
                                <span className="text-xs text-blue-400/80">{t.deckPlay.onThePlay}</span>
                                <span className={`text-xs font-semibold ${
                                  !hasData || matchup.wentFirstTotal === 0 ? 'text-gray-500' :
                                  matchup.wentFirstWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentFirstWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentFirstWinRate}%
                                </span>
                              </div>
                            )}
                            {/* Went second win rate */}
                            {(hasData ? matchup.wentSecondTotal : allMatchup.wentSecondTotal) > 0 && (
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-xs text-orange-400/80">{t.deckPlay.onTheDraw}</span>
                                <span className={`text-xs font-semibold ${
                                  !hasData || matchup.wentSecondTotal === 0 ? 'text-gray-500' :
                                  matchup.wentSecondWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentSecondWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentSecondWinRate}%
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

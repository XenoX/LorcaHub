import { ColorIcon } from '../cards/ColorIcon';
import { useLanguage } from '../../i18n/LanguageContext';
import type { SessionStats as SessionStatsType } from '../../types/deckPlay.types';

interface SessionStatsProps {
  stats: SessionStatsType;
}

export function SessionStats({ stats }: SessionStatsProps) {
  const { t } = useLanguage();

  const matchWinRateColor =
    stats.matchWinRate >= 60
      ? 'text-green-400'
      : stats.matchWinRate >= 40
      ? 'text-yellow-400'
      : 'text-red-400';

  const gameWinRateColor =
    stats.gameWinRate >= 60
      ? 'text-green-400'
      : stats.gameWinRate >= 40
      ? 'text-yellow-400'
      : 'text-red-400';

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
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
            <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
              <div className="text-2xl font-bold text-white mb-1">{stats.totalMatches}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.totalMatches}</div>
            </div>
            <div className="bg-gradient-to-br from-green-900/30 to-green-800/10 rounded-lg p-3 border border-green-600/30">
              <div className="text-2xl font-bold text-green-400 mb-1">{stats.matchWins}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.wins}</div>
            </div>
            <div className="bg-gradient-to-br from-red-900/30 to-red-800/10 rounded-lg p-3 border border-red-600/30">
              <div className="text-2xl font-bold text-red-400 mb-1">{stats.matchLosses}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.losses}</div>
            </div>
            <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
              <div className="text-2xl font-bold text-gray-400 mb-1">{stats.matchDraws}</div>
              <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.draws}</div>
            </div>
            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 rounded-lg p-3 border border-purple-600/30">
              <div className={`text-2xl font-bold mb-1 ${matchWinRateColor}`}>
                {stats.matchWinRate}%
              </div>
              <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.winRate}</div>
            </div>
          </div>
        </div>

        {/* Game Stats */}
        {stats.totalGames > 0 && (
          <div>
            <h5 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">{t.deckPlay.gameStats}</h5>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                <div className="text-2xl font-bold text-white mb-1">{stats.totalGames}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.totalGames}</div>
              </div>
              <div className="bg-gradient-to-br from-green-900/30 to-green-800/10 rounded-lg p-3 border border-green-600/30">
                <div className="text-2xl font-bold text-green-400 mb-1">{stats.gameWins}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.wins}</div>
              </div>
              <div className="bg-gradient-to-br from-red-900/30 to-red-800/10 rounded-lg p-3 border border-red-600/30">
                <div className="text-2xl font-bold text-red-400 mb-1">{stats.gameLosses}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.losses}</div>
              </div>
              <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                <div className="text-2xl font-bold text-gray-400 mb-1">{stats.gameDraws}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.draws}</div>
              </div>
              <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 rounded-lg p-3 border border-purple-600/30">
                <div className={`text-2xl font-bold mb-1 ${gameWinRateColor}`}>
                  {stats.gameWinRate}%
                </div>
                <div className="text-xs text-gray-400 uppercase tracking-wide">{t.deckPlay.winRate}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* By Format and Turn Order - Side by side on desktop */}
      {((stats.byFormat.BO1.wins + stats.byFormat.BO1.losses + stats.byFormat.BO1.draws > 0 ||
        stats.byFormat.BO3.wins + stats.byFormat.BO3.losses + stats.byFormat.BO3.draws > 0 ||
        stats.byFormat.BO5.wins + stats.byFormat.BO5.losses + stats.byFormat.BO5.draws > 0) ||
        (stats.byTurnOrder.first.total > 0 || stats.byTurnOrder.second.total > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* By Format */}
          {(stats.byFormat.BO1.wins + stats.byFormat.BO1.losses + stats.byFormat.BO1.draws > 0 ||
            stats.byFormat.BO3.wins + stats.byFormat.BO3.losses + stats.byFormat.BO3.draws > 0 ||
            stats.byFormat.BO5.wins + stats.byFormat.BO5.losses + stats.byFormat.BO5.draws > 0) && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                {t.deckPlay.byFormat}
              </h4>
              <div className="space-y-3">
                {(['BO1', 'BO3', 'BO5'] as const).map((format) => {
                  const formatStats = stats.byFormat[format];
                  const total = formatStats.wins + formatStats.losses + formatStats.draws;
                  if (total === 0) return null;

                  const winRate = total > 0 ? Math.round((formatStats.wins / total) * 100) : 0;
                  const winRateColor = winRate >= 60 ? 'text-green-400' : winRate >= 40 ? 'text-yellow-400' : 'text-red-400';

                  return (
                    <div key={format} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700/50">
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
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* By Turn Order */}
          {(stats.byTurnOrder.first.total > 0 || stats.byTurnOrder.second.total > 0) && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {t.deckPlay.turnOrder}
              </h4>
              <div className="space-y-3">
                {/* Went First */}
                {stats.byTurnOrder.first.total > 0 && (
                  <div className="bg-gray-900/50 rounded-lg p-4 border border-blue-600/30">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-lg font-bold text-blue-400">{t.deckPlay.wentFirst}</div>
                      <div className={`text-xl font-bold ${
                        stats.byTurnOrder.first.winRate >= 60 ? 'text-green-400' :
                        stats.byTurnOrder.first.winRate >= 40 ? 'text-yellow-400' :
                        'text-red-400'
                      }`}>
                        {stats.byTurnOrder.first.winRate}%
                      </div>
                    </div>
                    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full transition-all duration-500 ${
                          stats.byTurnOrder.first.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                          stats.byTurnOrder.first.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                          'bg-gradient-to-r from-red-500 to-red-400'
                        }`}
                        style={{ width: `${stats.byTurnOrder.first.winRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                          <span className="text-green-400 font-semibold">{stats.byTurnOrder.first.wins}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                          <span className="text-red-400 font-semibold">{stats.byTurnOrder.first.losses}</span>
                        </div>
                        {stats.byTurnOrder.first.draws > 0 && (
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <span className="text-gray-400 font-semibold">{stats.byTurnOrder.first.draws}</span>
                          </div>
                        )}
                      </div>
                      <span className="text-gray-500">{stats.byTurnOrder.first.total} {t.deckPlay.games}</span>
                    </div>
                  </div>
                )}

                {/* Went Second */}
                {stats.byTurnOrder.second.total > 0 && (
                  <div className="bg-gray-900/50 rounded-lg p-4 border border-orange-600/30">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-lg font-bold text-orange-400">{t.deckPlay.wentSecond}</div>
                      <div className={`text-xl font-bold ${
                        stats.byTurnOrder.second.winRate >= 60 ? 'text-green-400' :
                        stats.byTurnOrder.second.winRate >= 40 ? 'text-yellow-400' :
                        'text-red-400'
                      }`}>
                        {stats.byTurnOrder.second.winRate}%
                      </div>
                    </div>
                    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full transition-all duration-500 ${
                          stats.byTurnOrder.second.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                          stats.byTurnOrder.second.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                          'bg-gradient-to-r from-red-500 to-red-400'
                        }`}
                        style={{ width: `${stats.byTurnOrder.second.winRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                          <span className="text-green-400 font-semibold">{stats.byTurnOrder.second.wins}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                          <span className="text-red-400 font-semibold">{stats.byTurnOrder.second.losses}</span>
                        </div>
                        {stats.byTurnOrder.second.draws > 0 && (
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <span className="text-gray-400 font-semibold">{stats.byTurnOrder.second.draws}</span>
                          </div>
                        )}
                      </div>
                      <span className="text-gray-500">{stats.byTurnOrder.second.total} {t.deckPlay.games}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Matchups by Colors and Archetype - Side by side on desktop */}
      {(Object.keys(stats.matchupsByColors).length > 0 || Object.keys(stats.matchupsByArchetype).length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Matchups by Colors */}
          {Object.keys(stats.matchupsByColors).length > 0 && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                {t.deckPlay.matchupsByColors}
              </h4>
              <div className={Object.keys(stats.matchupsByColors).length >= 4 ? "grid grid-cols-2 gap-2" : "space-y-2"}>
                {Object.entries(stats.matchupsByColors)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([colors, matchup]) => {
                    const colorArray = colors.split('/');
                    const winRateColor =
                      matchup.winRate >= 60
                        ? 'text-green-400'
                        : matchup.winRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const gameWinRateColor =
                      matchup.gameWinRate >= 60
                        ? 'text-green-400'
                        : matchup.gameWinRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    return (
                      <div
                        key={colors}
                        className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50 hover:border-purple-500/30 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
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
                              matchup.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                              matchup.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                              'bg-gradient-to-r from-red-500 to-red-400'
                            }`}
                            style={{ width: `${matchup.winRate}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs mb-2">
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                            <span className="text-green-400 font-semibold">{matchup.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                            <span className="text-red-400 font-semibold">{matchup.losses}</span>
                          </div>
                          {matchup.draws > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{matchup.draws}</span>
                            </div>
                          )}
                        </div>
                        {/* Game win rate bar */}
                        {matchup.totalGames > 0 && (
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
                                  matchup.gameWinRate >= 60 ? 'bg-gradient-to-r from-green-500/70 to-green-400/70' :
                                  matchup.gameWinRate >= 40 ? 'bg-gradient-to-r from-yellow-500/70 to-yellow-400/70' :
                                  'bg-gradient-to-r from-red-500/70 to-red-400/70'
                                }`}
                                style={{ width: `${matchup.gameWinRate}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-green-400">{matchup.gameWins}</span>
                              <span className="text-gray-500">-</span>
                              <span className="text-red-400">{matchup.gameLosses}</span>
                              {matchup.gameDraws > 0 && (
                                <>
                                  <span className="text-gray-500">-</span>
                                  <span className="text-gray-400">{matchup.gameDraws}</span>
                                </>
                              )}
                            </div>
                            {/* Went first win rate */}
                            {matchup.wentFirstTotal > 0 && (
                              <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-gray-700/30">
                                <span className="text-xs text-blue-400/80">{t.deckPlay.onThePlay}</span>
                                <span className={`text-xs font-semibold ${
                                  matchup.wentFirstWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentFirstWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentFirstWinRate}%
                                </span>
                              </div>
                            )}
                            {/* Went second win rate */}
                            {matchup.wentSecondTotal > 0 && (
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-xs text-orange-400/80">{t.deckPlay.onTheDraw}</span>
                                <span className={`text-xs font-semibold ${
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
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Matchups by Archetype */}
          {Object.keys(stats.matchupsByArchetype).length > 0 && (
            <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-6 border border-gray-700">
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                {t.deckPlay.matchupsByArchetype}
              </h4>
              <div className={Object.keys(stats.matchupsByArchetype).length >= 4 ? "grid grid-cols-2 gap-2" : "space-y-2"}>
                {Object.entries(stats.matchupsByArchetype)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([archetype, matchup]) => {
                    const winRateColor =
                      matchup.winRate >= 60
                        ? 'text-green-400'
                        : matchup.winRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    const gameWinRateColor =
                      matchup.gameWinRate >= 60
                        ? 'text-green-400'
                        : matchup.gameWinRate >= 40
                        ? 'text-yellow-400'
                        : 'text-red-400';

                    return (
                      <div
                        key={archetype}
                        className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50 hover:border-purple-500/30 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="text-sm font-semibold text-white">{archetype}</div>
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
                              matchup.winRate >= 60 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                              matchup.winRate >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-400' :
                              'bg-gradient-to-r from-red-500 to-red-400'
                            }`}
                            style={{ width: `${matchup.winRate}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs mb-2">
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                            <span className="text-green-400 font-semibold">{matchup.wins}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                            <span className="text-red-400 font-semibold">{matchup.losses}</span>
                          </div>
                          {matchup.draws > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                              <span className="text-gray-400 font-semibold">{matchup.draws}</span>
                            </div>
                          )}
                        </div>
                        {/* Game win rate bar */}
                        {matchup.totalGames > 0 && (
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
                                  matchup.gameWinRate >= 60 ? 'bg-gradient-to-r from-green-500/70 to-green-400/70' :
                                  matchup.gameWinRate >= 40 ? 'bg-gradient-to-r from-yellow-500/70 to-yellow-400/70' :
                                  'bg-gradient-to-r from-red-500/70 to-red-400/70'
                                }`}
                                style={{ width: `${matchup.gameWinRate}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-green-400">{matchup.gameWins}</span>
                              <span className="text-gray-500">-</span>
                              <span className="text-red-400">{matchup.gameLosses}</span>
                              {matchup.gameDraws > 0 && (
                                <>
                                  <span className="text-gray-500">-</span>
                                  <span className="text-gray-400">{matchup.gameDraws}</span>
                                </>
                              )}
                            </div>
                            {/* Went first win rate */}
                            {matchup.wentFirstTotal > 0 && (
                              <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-gray-700/30">
                                <span className="text-xs text-blue-400/80">{t.deckPlay.onThePlay}</span>
                                <span className={`text-xs font-semibold ${
                                  matchup.wentFirstWinRate >= 60 ? 'text-green-400' :
                                  matchup.wentFirstWinRate >= 40 ? 'text-yellow-400' :
                                  'text-red-400'
                                }`}>
                                  {matchup.wentFirstWinRate}%
                                </span>
                              </div>
                            )}
                            {/* Went second win rate */}
                            {matchup.wentSecondTotal > 0 && (
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-xs text-orange-400/80">{t.deckPlay.onTheDraw}</span>
                                <span className={`text-xs font-semibold ${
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
                      </div>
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

import type { DeckPlayMatch, DeckPlayGame, SessionStats, MatchupStats } from '../types/deckPlay.types';
import { DeckPlayGameResult } from '../types/deckPlay.types';

/**
 * Calculate match result from games
 */
function getMatchResult(games: DeckPlayGame[]): DeckPlayGameResult | null {
  if (games.length === 0) return null;

  const wins = games.filter(g => g.result === DeckPlayGameResult.WIN).length;
  const losses = games.filter(g => g.result === DeckPlayGameResult.LOSS).length;

  if (wins > losses) return DeckPlayGameResult.WIN;
  if (losses > wins) return DeckPlayGameResult.LOSS;
  return DeckPlayGameResult.DRAW;
}

/**
 * Calculate session statistics from a list of matches
 */
export function calculateStatsFromMatches(matches: DeckPlayMatch[]): SessionStats {
  // Initialize stats
  const stats: SessionStats = {
    totalMatches: 0,
    matchWins: 0,
    matchLosses: 0,
    matchDraws: 0,
    matchWinRate: 0,
    totalGames: 0,
    gameWins: 0,
    gameLosses: 0,
    gameDraws: 0,
    gameWinRate: 0,
    matchupsByColors: {},
    matchupsByArchetype: {},
    byFormat: {
      BO1: { wins: 0, losses: 0, draws: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 },
      BO3: { wins: 0, losses: 0, draws: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 },
      BO5: { wins: 0, losses: 0, draws: 0, wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0, wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0 },
    },
    byTurnOrder: {
      first: { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0 },
      second: { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0 },
    },
  };

  // Helper to initialize matchup stats
  const initMatchupStats = (): MatchupStats => ({
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: 0,
    gameWins: 0,
    gameLosses: 0,
    gameDraws: 0,
    totalGames: 0,
    gameWinRate: 0,
    wentFirstWins: 0,
    wentFirstLosses: 0,
    wentFirstTotal: 0,
    wentFirstWinRate: 0,
    wentSecondWins: 0,
    wentSecondLosses: 0,
    wentSecondTotal: 0,
    wentSecondWinRate: 0,
  });

  // Process each match
  for (const match of matches) {
    const matchResult = getMatchResult(match.games);
    if (matchResult === null) continue;

    stats.totalMatches++;

    // Match results
    if (matchResult === DeckPlayGameResult.WIN) stats.matchWins++;
    else if (matchResult === DeckPlayGameResult.LOSS) stats.matchLosses++;
    else stats.matchDraws++;

    // Format stats
    const format = match.format as 'BO1' | 'BO3' | 'BO5';
    if (matchResult === DeckPlayGameResult.WIN) stats.byFormat[format].wins++;
    else if (matchResult === DeckPlayGameResult.LOSS) stats.byFormat[format].losses++;
    else stats.byFormat[format].draws++;

    // Color matchup key
    const colorKey = match.opponentColors.sort().join('/');
    if (!stats.matchupsByColors[colorKey]) {
      stats.matchupsByColors[colorKey] = initMatchupStats();
    }
    const colorStats = stats.matchupsByColors[colorKey];
    colorStats.total++;
    if (matchResult === DeckPlayGameResult.WIN) colorStats.wins++;
    else if (matchResult === DeckPlayGameResult.LOSS) colorStats.losses++;
    else colorStats.draws++;

    // Archetype matchups
    for (const archetype of match.opponentArchetypes) {
      if (!stats.matchupsByArchetype[archetype]) {
        stats.matchupsByArchetype[archetype] = initMatchupStats();
      }
      const archetypeStats = stats.matchupsByArchetype[archetype];
      archetypeStats.total++;
      if (matchResult === DeckPlayGameResult.WIN) archetypeStats.wins++;
      else if (matchResult === DeckPlayGameResult.LOSS) archetypeStats.losses++;
      else archetypeStats.draws++;
    }

    // Process games
    for (const game of match.games) {
      stats.totalGames++;
      if (game.result === DeckPlayGameResult.WIN) stats.gameWins++;
      else if (game.result === DeckPlayGameResult.LOSS) stats.gameLosses++;
      else stats.gameDraws++;

      // Color stats for games
      colorStats.totalGames++;
      if (game.result === DeckPlayGameResult.WIN) colorStats.gameWins++;
      else if (game.result === DeckPlayGameResult.LOSS) colorStats.gameLosses++;
      else colorStats.gameDraws++;

      // Archetype stats for games
      for (const archetype of match.opponentArchetypes) {
        const archetypeStats = stats.matchupsByArchetype[archetype];
        archetypeStats.totalGames++;
        if (game.result === DeckPlayGameResult.WIN) archetypeStats.gameWins++;
        else if (game.result === DeckPlayGameResult.LOSS) archetypeStats.gameLosses++;
        else archetypeStats.gameDraws++;
      }

      // Turn order stats
      if (game.wentFirst === true) {
        stats.byTurnOrder.first.total++;
        if (game.result === DeckPlayGameResult.WIN) stats.byTurnOrder.first.wins++;
        else if (game.result === DeckPlayGameResult.LOSS) stats.byTurnOrder.first.losses++;
        else stats.byTurnOrder.first.draws++;

        // Format turn order
        stats.byFormat[format].wentFirstTotal++;
        if (game.result === DeckPlayGameResult.WIN) stats.byFormat[format].wentFirstWins++;
        else if (game.result === DeckPlayGameResult.LOSS) stats.byFormat[format].wentFirstLosses++;

        // Color turn order
        colorStats.wentFirstTotal++;
        if (game.result === DeckPlayGameResult.WIN) colorStats.wentFirstWins++;
        else if (game.result === DeckPlayGameResult.LOSS) colorStats.wentFirstLosses++;

        // Archetype turn order
        for (const archetype of match.opponentArchetypes) {
          const archetypeStats = stats.matchupsByArchetype[archetype];
          archetypeStats.wentFirstTotal++;
          if (game.result === DeckPlayGameResult.WIN) archetypeStats.wentFirstWins++;
          else if (game.result === DeckPlayGameResult.LOSS) archetypeStats.wentFirstLosses++;
        }
      } else if (game.wentFirst === false) {
        stats.byTurnOrder.second.total++;
        if (game.result === DeckPlayGameResult.WIN) stats.byTurnOrder.second.wins++;
        else if (game.result === DeckPlayGameResult.LOSS) stats.byTurnOrder.second.losses++;
        else stats.byTurnOrder.second.draws++;

        // Format turn order
        stats.byFormat[format].wentSecondTotal++;
        if (game.result === DeckPlayGameResult.WIN) stats.byFormat[format].wentSecondWins++;
        else if (game.result === DeckPlayGameResult.LOSS) stats.byFormat[format].wentSecondLosses++;

        // Color turn order
        colorStats.wentSecondTotal++;
        if (game.result === DeckPlayGameResult.WIN) colorStats.wentSecondWins++;
        else if (game.result === DeckPlayGameResult.LOSS) colorStats.wentSecondLosses++;

        // Archetype turn order
        for (const archetype of match.opponentArchetypes) {
          const archetypeStats = stats.matchupsByArchetype[archetype];
          archetypeStats.wentSecondTotal++;
          if (game.result === DeckPlayGameResult.WIN) archetypeStats.wentSecondWins++;
          else if (game.result === DeckPlayGameResult.LOSS) archetypeStats.wentSecondLosses++;
        }
      }
    }
  }

  // Calculate win rates
  stats.matchWinRate = stats.totalMatches > 0 ? Math.round((stats.matchWins / stats.totalMatches) * 100) : 0;
  stats.gameWinRate = stats.totalGames > 0 ? Math.round((stats.gameWins / stats.totalGames) * 100) : 0;

  // Turn order win rates
  stats.byTurnOrder.first.winRate = stats.byTurnOrder.first.total > 0
    ? Math.round((stats.byTurnOrder.first.wins / stats.byTurnOrder.first.total) * 100) : 0;
  stats.byTurnOrder.second.winRate = stats.byTurnOrder.second.total > 0
    ? Math.round((stats.byTurnOrder.second.wins / stats.byTurnOrder.second.total) * 100) : 0;

  // Format win rates
  for (const format of ['BO1', 'BO3', 'BO5'] as const) {
    const f = stats.byFormat[format];
    f.wentFirstWinRate = f.wentFirstTotal > 0 ? Math.round((f.wentFirstWins / f.wentFirstTotal) * 100) : 0;
    f.wentSecondWinRate = f.wentSecondTotal > 0 ? Math.round((f.wentSecondWins / f.wentSecondTotal) * 100) : 0;
  }

  // Color matchup win rates
  for (const key in stats.matchupsByColors) {
    const m = stats.matchupsByColors[key];
    m.winRate = m.total > 0 ? Math.round((m.wins / m.total) * 100) : 0;
    m.gameWinRate = m.totalGames > 0 ? Math.round((m.gameWins / m.totalGames) * 100) : 0;
    m.wentFirstWinRate = m.wentFirstTotal > 0 ? Math.round((m.wentFirstWins / m.wentFirstTotal) * 100) : 0;
    m.wentSecondWinRate = m.wentSecondTotal > 0 ? Math.round((m.wentSecondWins / m.wentSecondTotal) * 100) : 0;
  }

  // Archetype matchup win rates
  for (const key in stats.matchupsByArchetype) {
    const m = stats.matchupsByArchetype[key];
    m.winRate = m.total > 0 ? Math.round((m.wins / m.total) * 100) : 0;
    m.gameWinRate = m.totalGames > 0 ? Math.round((m.gameWins / m.totalGames) * 100) : 0;
    m.wentFirstWinRate = m.wentFirstTotal > 0 ? Math.round((m.wentFirstWins / m.wentFirstTotal) * 100) : 0;
    m.wentSecondWinRate = m.wentSecondTotal > 0 ? Math.round((m.wentSecondWins / m.wentSecondTotal) * 100) : 0;
  }

  return stats;
}

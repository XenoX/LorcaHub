import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { deckPlayService } from '../services/deckPlayService';
import { useLanguage } from '../i18n/LanguageContext';
import { ColorIcon } from '../components/cards/ColorIcon';
import { SessionStats } from '../components/deckPlay/SessionStats';
import { CardReferencedText } from '../components/decks/CardReferencedText';
import type { SessionWithMatches } from '../types/deckPlay.types';
import { calculateMatchResult, DeckPlayGameResult } from '../types/deckPlay.types';
import { LORCANA_COLORS } from '../types/card.types';

export function PublicSessionsPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const { t, language } = useLanguage();
  const [selectedSession, setSelectedSession] = useState<SessionWithMatches | null>(null);

  // Fetch deck info
  const { data: deck, isLoading: isDeckLoading, error: deckError } = useQuery({
    queryKey: ['sharedDeck', shareToken],
    queryFn: () => deckPlayService.getSharedDeck(shareToken!),
    enabled: !!shareToken,
  });

  // Fetch sessions
  const { data: sessions = [], isLoading: isSessionsLoading } = useQuery({
    queryKey: ['sharedSessions', shareToken],
    queryFn: () => deckPlayService.getSharedSessions(shareToken!),
    enabled: !!shareToken,
  });

  // Fetch global stats
  const { data: globalStats } = useQuery({
    queryKey: ['sharedGlobalStats', shareToken],
    queryFn: () => deckPlayService.getSharedGlobalStats(shareToken!),
    enabled: !!shareToken && sessions.length > 0,
  });

  // Fetch selected session stats
  const { data: sessionStats } = useQuery({
    queryKey: ['sharedSessionStats', shareToken, selectedSession?.id],
    queryFn: () => deckPlayService.getSharedSessionStats(shareToken!, selectedSession!.id),
    enabled: !!shareToken && !!selectedSession,
  });

  if (isDeckLoading || isSessionsLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (deckError || !deck) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">
            {t.deckPlay?.invalidShareLink || 'Invalid share link'}
          </h1>
          <p className="text-gray-400">
            {t.deckPlay?.shareExpiredOrRevoked || 'This link may have expired or been revoked.'}
          </p>
        </div>
      </div>
    );
  }

  // Build card list text
  const cardListText = deck.deckCards
    .filter((dc: any) => !dc.isSideboard)
    .sort((a: any, b: any) => {
      const aTranslation = a.card.translations.find((tr: any) => tr.language === language) || a.card.translations[0];
      const bTranslation = b.card.translations.find((tr: any) => tr.language === language) || b.card.translations[0];
      return (aTranslation?.name || '').localeCompare(bTranslation?.name || '');
    })
    .map((dc: any) => `${dc.quantity}x {#${dc.cardId}}`)
    .join('\n');

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              {[...deck.colors]
                .sort((a: string, b: string) =>
                  LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) -
                  LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number])
                )
                .map((color: string) => (
                  <ColorIcon key={color} color={color} size="lg" />
                ))}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{deck.name}</h1>
              {deck.user?.username && (
                <p className="text-gray-400 text-sm">
                  {t.decks?.createdBy || 'Created by'} {deck.user.username}
                </p>
              )}
            </div>
          </div>
          <span className="px-3 py-1 bg-purple-600/20 text-purple-400 rounded-full text-sm font-medium">
            {deck.format}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Card list */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-lg font-bold text-white mb-4">
                {t.decks?.deckCards || 'Deck Cards'} ({deck.deckCards.filter((dc: any) => !dc.isSideboard).reduce((sum: number, dc: any) => sum + dc.quantity, 0)})
              </h2>
              <div className="text-sm text-gray-300 space-y-1">
                <CardReferencedText text={cardListText} />
              </div>
            </div>
          </div>

          {/* Right column: Sessions and stats */}
          <div className="lg:col-span-2 space-y-6">
            {/* Global Stats */}
            {globalStats && sessions.length > 0 && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-lg font-bold text-white mb-4">
                  {t.deckPlay?.globalStats || 'Global Stats'}
                </h2>
                <SessionStats stats={globalStats} />
              </div>
            )}

            {/* Sessions list or detail */}
            {selectedSession ? (
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center gap-4 mb-6">
                  <button
                    onClick={() => setSelectedSession(null)}
                    className="text-gray-400 hover:text-white transition"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div>
                    <h2 className="text-xl font-bold text-white">{selectedSession.name}</h2>
                    {selectedSession.description && (
                      <p className="text-gray-400 text-sm">{selectedSession.description}</p>
                    )}
                  </div>
                </div>

                {/* Session Stats */}
                {sessionStats && <SessionStats stats={sessionStats} />}

                {/* Matches */}
                <div className="mt-6">
                  <h3 className="text-lg font-bold text-white mb-4">
                    {t.deckPlay?.matches || 'Matches'} ({selectedSession.matches.length})
                  </h3>
                  {selectedSession.matches.length === 0 ? (
                    <p className="text-gray-400">{t.deckPlay?.noMatchesRecorded || 'No matches recorded'}</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedSession.matches.map((match) => {
                        const matchResult = calculateMatchResult(match.games);
                        const wins = match.games.filter(g => g.result === DeckPlayGameResult.WIN).length;
                        const losses = match.games.filter(g => g.result === DeckPlayGameResult.LOSS).length;

                        return (
                          <div
                            key={match.id}
                            className={`p-4 rounded-lg border ${
                              matchResult === DeckPlayGameResult.WIN
                                ? 'bg-green-900/20 border-green-500/30'
                                : matchResult === DeckPlayGameResult.LOSS
                                ? 'bg-red-900/20 border-red-500/30'
                                : 'bg-gray-700/50 border-gray-600'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${
                                  matchResult === DeckPlayGameResult.WIN
                                    ? 'bg-green-500/20 text-green-400'
                                    : matchResult === DeckPlayGameResult.LOSS
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-gray-500/20 text-gray-400'
                                }`}>
                                  {matchResult ? t.deckPlay?.[matchResult.toLowerCase() as 'win' | 'loss' | 'draw'] : '-'}
                                </span>
                                <div className="flex items-center gap-1">
                                  {[...match.opponentColors]
                                    .sort((a, b) =>
                                      LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) -
                                      LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number])
                                    )
                                    .map((color) => (
                                      <ColorIcon key={color} color={color} size="sm" />
                                    ))}
                                </div>
                                {match.opponentName && (
                                  <span className="text-white text-sm">{match.opponentName}</span>
                                )}
                              </div>
                              <span className="text-gray-400 text-sm">
                                {match.format} • {wins}-{losses}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-lg font-bold text-white mb-4">
                  {t.deckPlay?.sessions || 'Sessions'} ({sessions.length})
                </h2>
                {sessions.length === 0 ? (
                  <p className="text-gray-400">{t.deckPlay?.noSessions || 'No sessions yet'}</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((session) => {
                      const matchResults = session.matches.map(m => calculateMatchResult(m.games));
                      const wins = matchResults.filter(r => r === DeckPlayGameResult.WIN).length;
                      const losses = matchResults.filter(r => r === DeckPlayGameResult.LOSS).length;
                      const totalMatches = session.matches.length;
                      const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

                      return (
                        <div
                          key={session.id}
                          onClick={() => setSelectedSession(session)}
                          className="p-4 bg-gray-700/50 rounded-lg border border-gray-600 hover:border-purple-500/50 cursor-pointer transition"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-white">{session.name}</h3>
                            <span className="text-gray-400 text-sm">
                              {new Date(session.createdAt).toLocaleDateString(language)}
                            </span>
                          </div>
                          {totalMatches > 0 && (
                            <div className="flex items-center gap-4 text-sm">
                              <span className={`font-bold ${
                                winRate >= 60 ? 'text-green-400' :
                                winRate >= 40 ? 'text-yellow-400' :
                                'text-red-400'
                              }`}>
                                {winRate}%
                              </span>
                              <span className="text-gray-400">
                                {wins}W - {losses}L
                              </span>
                              <span className="text-gray-500">
                                {totalMatches} {t.deckPlay?.matches || 'matches'}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

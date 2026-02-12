import { useState } from 'react';
import { X, Download, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { deckService } from '../../services/deckService';
import {
  exportTournamentDecksAsJSON,
  downloadJSON,
  type TournamentDeckExportData,
} from '../../utils/deckExport';
import type { Tournament, TournamentStanding } from '../../types/tournament.types';
import { ParticipantRole } from '../../types/tournament.types';

interface ExportTournamentDecksModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournament: Tournament;
  standings: TournamentStanding[];
}

export function ExportTournamentDecksModal({
  isOpen,
  onClose,
  tournament,
  standings,
}: ExportTournamentDecksModalProps) {
  const { t, language } = useLanguage();
  const [topN, setTopN] = useState<string>('');
  const [tournamentName, setTournamentName] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filter standings to only include players with tournament decks
  const playersWithDecks = standings.filter(
    (s) =>
      s.participant?.role === ParticipantRole.PLAYER &&
      s.participant?.tournamentDeckId
  );

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);

    try {
      const topNValue = topN ? parseInt(topN, 10) : undefined;

      // Determine which standings to export
      let standingsToExport = [...playersWithDecks];

      // Sort by placement
      standingsToExport.sort((a, b) => {
        const placementA = a.finalPlacement ?? Infinity;
        const placementB = b.finalPlacement ?? Infinity;
        return placementA - placementB;
      });

      // Limit to top N if specified
      if (topNValue && topNValue > 0) {
        standingsToExport = standingsToExport.slice(0, topNValue);
      }

      if (standingsToExport.length === 0) {
        setError(t.tournaments.exportDecksNoDecks || 'Aucun deck à exporter');
        setIsExporting(false);
        return;
      }

      // Fetch all tournament decks
      const deckPromises = standingsToExport.map(async (standing) => {
        const tournamentDeckId = standing.participant?.tournamentDeckId;
        if (!tournamentDeckId) return null;

        try {
          const deck = await deckService.getTournamentDeck(tournamentDeckId);
          return { standing, deck } as TournamentDeckExportData;
        } catch (err) {
          console.error(`Failed to fetch deck ${tournamentDeckId}:`, err);
          return null;
        }
      });

      const results = await Promise.all(deckPromises);
      const validResults = results.filter(
        (r): r is TournamentDeckExportData => r !== null
      );

      if (validResults.length === 0) {
        setError(t.tournaments.exportDecksNoDecks || 'Aucun deck à exporter');
        setIsExporting(false);
        return;
      }

      // Generate and download JSON
      const json = exportTournamentDecksAsJSON(
        validResults,
        tournamentName || undefined,
        topNValue,
        language
      );

      const topSuffix = topNValue ? `_top_${topNValue}` : '';
      const filename = tournamentName
        ? `${tournamentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}${topSuffix}_decks.json`
        : `tournament_${tournament.id.slice(0, 8)}${topSuffix}_decks.json`;

      downloadJSON(json, filename);
      onClose();
    } catch (err) {
      console.error('Export error:', err);
      setError(t.common?.error || 'Une erreur est survenue');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl max-w-lg w-full border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-600/20 rounded-lg">
              <Download size={24} className="text-green-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {t.tournaments.exportDecks || 'Exporter les decks'}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {playersWithDecks.length}{' '}
                {playersWithDecks.length === 1
                  ? t.tournaments.deckAvailable || 'deck disponible'
                  : t.tournaments.decksAvailable || 'decks disponibles'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Top N field */}
          <div>
            <label
              htmlFor="topN"
              className="block text-sm font-medium text-gray-300 mb-2"
            >
              {t.tournaments.exportDecksTop || 'Top (optionnel)'}
            </label>
            <input
              type="number"
              id="topN"
              value={topN}
              onChange={(e) => setTopN(e.target.value)}
              min="1"
              max={playersWithDecks.length}
              placeholder={
                t.tournaments.exportDecksTopPlaceholder || 'Tous les joueurs'
              }
              className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              {t.tournaments.exportDecksTopHint ||
                'Laissez vide pour exporter tous les decks'}
            </p>
          </div>

          {/* Tournament name field */}
          <div>
            <label
              htmlFor="tournamentName"
              className="block text-sm font-medium text-gray-300 mb-2"
            >
              {t.tournaments.exportDecksTournamentName ||
                'Nom du tournoi (optionnel)'}
            </label>
            <input
              type="text"
              id="tournamentName"
              value={tournamentName}
              onChange={(e) => setTournamentName(e.target.value)}
              maxLength={30}
              placeholder={tournament.name}
              className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              {t.tournaments.exportDecksTournamentNameHint ||
                'Sera affiché dans le nom de chaque deck'}
            </p>
          </div>

          {/* Name format preview */}
          <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-700">
            <p className="text-xs text-gray-400 mb-1">
              {t.tournaments.exportDecksNamePreview || 'Format du nom :'}
            </p>
            <p className="text-sm text-white font-mono">
              {tournamentName
                ? `${tournamentName} - 1 - Pseudo`
                : '1 - Pseudo'}
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-800">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            {t.common?.cancel || 'Annuler'}
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || playersWithDecks.length === 0}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isExporting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {t.tournaments.exporting || 'Export...'}
              </>
            ) : (
              <>
                <Download size={18} />
                {t.tournaments.exportDecksButton || 'Exporter'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

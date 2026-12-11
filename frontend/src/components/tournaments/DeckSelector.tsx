import { useEffect, useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle, XCircle, ChevronDown } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { deckService } from '../../services/deckService';
import { TournamentFormat } from '../../types/tournament.types';
import { DeckFormat } from '../../types/deck.types';
import { ColorIcons } from '../cards/ColorIcon';

interface DeckSelectorProps {
  tournamentFormat: TournamentFormat;
  selectedDeckId: string | undefined;
  onDeckSelect: (deckId: string | undefined) => void;
  optional?: boolean;
  showModifiableHint?: boolean;
}

export function DeckSelector({ tournamentFormat, selectedDeckId, onDeckSelect, optional = false, showModifiableHint = false }: DeckSelectorProps) {
  const t = useTranslation();

  // Fetch all user's decks (we'll filter client-side)
  // staleTime: 0 ensures we always refetch when the modal opens to get newly imported decks
  const { data: decksData, isLoading, error } = useQuery({
    queryKey: ['user-decks'],
    queryFn: () => deckService.getAllDecks({ kind: 'DECK' }),
    staleTime: 0,
  });

  // Filter decks based on tournament format
  // CORE tournaments: only CORE decks
  // INFINITY tournaments: CORE and INFINITY decks
  // UNRESTRICTED tournaments: all decks
  const allDecks = decksData?.decks || [];
  const decks = allDecks.filter((deck) => {
    if (tournamentFormat === TournamentFormat.UNRESTRICTED) {
      return true;
    }
    if (tournamentFormat === TournamentFormat.CORE) {
      return deck.format === DeckFormat.CORE;
    } else {
      // INFINITY tournaments accept both CORE and INFINITY decks
      return deck.format === DeckFormat.CORE || deck.format === DeckFormat.INFINITY;
    }
  });

  // Helper to get validity based on tournament format
  const isDeckValid = (deck: { isValidCore: boolean; isValidInfinity: boolean }) => {
    if (tournamentFormat === TournamentFormat.UNRESTRICTED) return true;
    return tournamentFormat === TournamentFormat.CORE ? deck.isValidCore : deck.isValidInfinity;
  };

  // Auto-select if only one valid deck
  useEffect(() => {
    if (decks.length === 1 && isDeckValid(decks[0]) && !selectedDeckId) {
      onDeckSelect(decks[0].id);
    }
  }, [decks, selectedDeckId, onDeckSelect, tournamentFormat]);

  const renderDeckLabel = () => {
    if (optional) {
      return (
        <>
          {t.tournaments.deckSelector.deckLabel} <span className="text-gray-500">({t.common.optional})</span>
        </>
      );
    }
    return t.tournaments.deckSelector.deckRequired;
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">
          {renderDeckLabel()}
        </label>
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-center text-gray-400">
          {t.tournaments.deckSelector.loadingDecks}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">
          {renderDeckLabel()}
        </label>
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-4 text-center text-red-400">
          {t.tournaments.deckSelector.errorLoadingDecks}
        </div>
      </div>
    );
  }

  if (decks.length === 0) {
    const formatText = tournamentFormat === TournamentFormat.CORE
      ? t.tournaments.deckSelector.formatCore
      : tournamentFormat === TournamentFormat.UNRESTRICTED
      ? (t.tournaments.deckSelector as any).formatUnrestricted || 'UNRESTRICTED'
      : t.tournaments.deckSelector.formatCoreOrInfinity;

    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">
          {renderDeckLabel()}
        </label>
        <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle size={20} className="text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-300">
              <p className="font-medium mb-1">{t.tournaments.deckSelector.noDeckFound}</p>
              <p className="text-yellow-400">
                {t.tournaments.deckSelector.noDeckFoundHelp.replace('{format}', formatText)}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-3">
          <p className="text-xs text-blue-300">
            <strong>{t.tournaments.deckSelector.deckCopyNotice}</strong> {t.tournaments.deckSelector.deckCopyNoticeText}
          </p>
        </div>
      </div>
    );
  }

  // If there are 2 or more decks, show a custom dropdown
  if (decks.length >= 2) {
    return (
      <DeckDropdown
        decks={decks}
        selectedDeckId={selectedDeckId}
        onDeckSelect={onDeckSelect}
        tournamentFormat={tournamentFormat}
        t={t}
        optional={optional}
        showModifiableHint={showModifiableHint}
      />
    );
  }

  // If there's only 1 deck, show it as a button
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">
        {renderDeckLabel()}
      </label>
      <div className="space-y-2">
        {decks.map((deck) => {
          const isSelected = selectedDeckId === deck.id;
          const isValid = isDeckValid(deck);

          return (
            <button
              key={deck.id}
              type="button"
              onClick={() => onDeckSelect(deck.id)}
              disabled={!isValid}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                isSelected
                  ? 'bg-indigo-900/30 border-indigo-600'
                  : isValid
                  ? 'bg-gray-800 border-gray-700 hover:border-gray-600'
                  : 'bg-gray-900 border-gray-800 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-white truncate">{deck.name}</h4>
                    {isValid ? (
                      <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
                    ) : (
                      <XCircle size={16} className="text-red-500 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
                    <span>{deck.format}</span>
                    {deck.colors.length > 0 && (
                      <>
                        <span>•</span>
                        <ColorIcons colors={deck.colors} size="sm" />
                      </>
                    )}
                  </div>
                  {!isValid && (
                    <p className="text-xs text-red-400 mt-1">
                      {t.tournaments.deckSelector.invalidDeckWarning}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-400 mt-2">
        {tournamentFormat === TournamentFormat.CORE
          ? t.tournaments.deckSelector.coreOnlyHelp
          : tournamentFormat === TournamentFormat.UNRESTRICTED
          ? (t.tournaments.deckSelector as any).unrestrictedHelp || 'All decks can be selected, no restrictions'
          : t.tournaments.deckSelector.coreAndInfinityHelp}
      </p>
      {showModifiableHint && (
        <p className="text-xs text-gray-400 mt-1">
          {(t.tournaments.deckSelector as any).deckModifiableUntilStart || 'Vous pouvez modifier votre deck jusqu\'au début du tournoi.'}
        </p>
      )}
      <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-3 mt-2">
        <p className="text-xs text-blue-300">
          <strong>{t.tournaments.deckSelector.deckCopyNotice}</strong> {t.tournaments.deckSelector.deckCopyNoticeText}
        </p>
      </div>
    </div>
  );
}

// Custom dropdown component for deck selection with color icons
interface DeckDropdownProps {
  decks: Array<{
    id: string;
    name: string;
    format: string;
    colors: string[];
    isValidCore: boolean;
    isValidInfinity: boolean;
  }>;
  selectedDeckId: string | undefined;
  onDeckSelect: (deckId: string | undefined) => void;
  tournamentFormat: TournamentFormat;
  t: ReturnType<typeof useTranslation>;
  optional?: boolean;
  showModifiableHint?: boolean;
}

function DeckDropdown({ decks, selectedDeckId, onDeckSelect, tournamentFormat, t, optional = false, showModifiableHint = false }: DeckDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Helper to get validity based on tournament format
  const isDeckValid = (deck: { isValidCore: boolean; isValidInfinity: boolean }) => {
    if (tournamentFormat === TournamentFormat.UNRESTRICTED) return true;
    return tournamentFormat === TournamentFormat.CORE ? deck.isValidCore : deck.isValidInfinity;
  };

  const selectedDeck = decks.find((d) => d.id === selectedDeckId);
  const validDecks = decks.filter((d) => isDeckValid(d));
  const invalidDecks = decks.filter((d) => !isDeckValid(d));

  const renderDeckLabel = () => {
    if (optional) {
      return (
        <>
          {t.tournaments.deckSelector.deckLabel} <span className="text-gray-500">({t.common.optional})</span>
        </>
      );
    }
    return t.tournaments.deckSelector.deckRequired;
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">
        {renderDeckLabel()}
      </label>

      {/* Custom dropdown */}
      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 flex items-center justify-between"
        >
          {selectedDeck ? (
            <div className="flex items-center gap-3">
              <span className="truncate">{selectedDeck.name}</span>
              <span className="text-gray-400 text-sm">({selectedDeck.format})</span>
              {selectedDeck.colors.length > 0 && (
                <ColorIcons colors={selectedDeck.colors} size="sm" />
              )}
            </div>
          ) : (
            <span className="text-gray-400">{t.tournaments.deckSelector.selectDeck}</span>
          )}
          <ChevronDown size={20} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-64 overflow-y-auto">
            {/* No deck option (only when optional) */}
            {optional && selectedDeckId && (
              <button
                type="button"
                onClick={() => {
                  onDeckSelect(undefined);
                  setIsOpen(false);
                }}
                className="w-full px-4 py-3 text-left hover:bg-gray-700 flex items-center gap-3 border-b border-gray-700"
              >
                <XCircle size={16} className="text-gray-400" />
                <span className="text-gray-400">{(t.tournaments.deckSelector as any).noDeck || 'Aucun deck'}</span>
              </button>
            )}

            {/* Valid decks */}
            {validDecks.length > 0 && (
              <>
                <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-900/50">
                  {t.tournaments.deckSelector.validDecks}
                </div>
                {validDecks.map((deck) => (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => {
                      onDeckSelect(deck.id);
                      setIsOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-left hover:bg-gray-700 flex items-center gap-3 ${
                      selectedDeckId === deck.id ? 'bg-indigo-900/30' : ''
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-white truncate">{deck.name}</span>
                        <span className="text-gray-400 text-sm">({deck.format})</span>
                      </div>
                    </div>
                    {deck.colors.length > 0 && (
                      <ColorIcons colors={deck.colors} size="sm" />
                    )}
                  </button>
                ))}
              </>
            )}

            {/* Invalid decks */}
            {invalidDecks.length > 0 && (
              <>
                <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-900/50">
                  {t.tournaments.deckSelector.invalidDecks}
                </div>
                {invalidDecks.map((deck) => (
                  <div
                    key={deck.id}
                    className="w-full px-4 py-3 text-left opacity-50 cursor-not-allowed flex items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-white truncate">{deck.name}</span>
                        <span className="text-gray-400 text-sm">({deck.format})</span>
                      </div>
                    </div>
                    {deck.colors.length > 0 && (
                      <ColorIcons colors={deck.colors} size="sm" />
                    )}
                    <XCircle size={16} className="text-red-500 flex-shrink-0" />
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Selected deck details */}
      {selectedDeck && (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-3 mt-2">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-white">{selectedDeck.name}</h4>
            {isDeckValid(selectedDeck) ? (
              <CheckCircle size={16} className="text-green-500" />
            ) : (
              <XCircle size={16} className="text-red-500" />
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
            <span>{selectedDeck.format}</span>
            {selectedDeck.colors.length > 0 && (
              <>
                <span>•</span>
                <ColorIcons colors={selectedDeck.colors} size="sm" />
              </>
            )}
          </div>
          {!isDeckValid(selectedDeck) && (
            <p className="text-xs text-red-400 mt-1">
              {t.tournaments.deckSelector.invalidDeckWarning}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-gray-400 mt-2">
        {tournamentFormat === TournamentFormat.CORE
          ? t.tournaments.deckSelector.coreOnlyHelp
          : tournamentFormat === TournamentFormat.UNRESTRICTED
          ? (t.tournaments.deckSelector as any).unrestrictedHelp || 'All decks can be selected, no restrictions'
          : t.tournaments.deckSelector.coreAndInfinityHelp}
      </p>
      {showModifiableHint && (
        <p className="text-xs text-gray-400 mt-1">
          {(t.tournaments.deckSelector as any).deckModifiableUntilStart || 'Vous pouvez modifier votre deck jusqu\'au début du tournoi.'}
        </p>
      )}
      <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-3 mt-2">
        <p className="text-xs text-blue-300">
          <strong>{t.tournaments.deckSelector.deckCopyNotice}</strong> {t.tournaments.deckSelector.deckCopyNoticeText}
        </p>
      </div>
    </div>
  );
}

import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, XCircle, ClipboardCheck, LogIn, Loader2, Info, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { deckService } from '../../services/deckService';
import { ColorIcons } from '../cards/ColorIcon';
import { validateDeckForGameMode } from '../../utils/gameModeValidation';
import type { GameModeConfig, ValidationRuleResult } from '../../utils/gameModeValidation';
import type { DeckWithCards } from '../../types/deck.types';

interface GameModeDeckValidatorProps {
  /** Rules to check, or a function of the selected deck (undefined = rules can't be determined yet) */
  config: GameModeConfig | ((deck: DeckWithCards) => GameModeConfig | undefined);
  colorTheme: 'emerald' | 'violet' | 'rose' | 'amber' | 'indigo' | 'purple';
  infoNote?: string;
  compact?: boolean;
  /** Extra controls shown under the deck selector once a deck is loaded */
  deckExtra?: (deck: DeckWithCards) => ReactNode;
  /** Message shown when `config` returns undefined for the selected deck */
  missingConfigMessage?: string;
}

const themeClasses = {
  emerald: {
    gradientFrom: 'from-emerald-600',
    gradientTo: 'to-teal-600',
    bgAccent: 'bg-emerald-500/20',
    borderAccent: 'border-emerald-500/30',
    textAccent: 'text-emerald-400',
    textLight: 'text-emerald-300',
    ringFocus: 'focus:ring-emerald-500',
    btnBg: 'bg-emerald-600 hover:bg-emerald-500',
  },
  violet: {
    gradientFrom: 'from-violet-600',
    gradientTo: 'to-fuchsia-600',
    bgAccent: 'bg-violet-500/20',
    borderAccent: 'border-violet-500/30',
    textAccent: 'text-violet-400',
    textLight: 'text-violet-300',
    ringFocus: 'focus:ring-violet-500',
    btnBg: 'bg-violet-600 hover:bg-violet-500',
  },
  rose: {
    gradientFrom: 'from-rose-600',
    gradientTo: 'to-red-600',
    bgAccent: 'bg-rose-500/20',
    borderAccent: 'border-rose-500/30',
    textAccent: 'text-rose-400',
    textLight: 'text-rose-300',
    ringFocus: 'focus:ring-rose-500',
    btnBg: 'bg-rose-600 hover:bg-rose-500',
  },
  amber: {
    gradientFrom: 'from-amber-600',
    gradientTo: 'to-orange-600',
    bgAccent: 'bg-amber-500/20',
    borderAccent: 'border-amber-500/30',
    textAccent: 'text-amber-400',
    textLight: 'text-amber-300',
    ringFocus: 'focus:ring-amber-500',
    btnBg: 'bg-amber-600 hover:bg-amber-500',
  },
  indigo: {
    gradientFrom: 'from-indigo-600',
    gradientTo: 'to-blue-600',
    bgAccent: 'bg-indigo-500/20',
    borderAccent: 'border-indigo-500/30',
    textAccent: 'text-indigo-400',
    textLight: 'text-indigo-300',
    ringFocus: 'focus:ring-indigo-500',
    btnBg: 'bg-indigo-600 hover:bg-indigo-500',
  },
  purple: {
    gradientFrom: 'from-purple-600',
    gradientTo: 'to-pink-600',
    bgAccent: 'bg-purple-500/20',
    borderAccent: 'border-purple-500/30',
    textAccent: 'text-purple-400',
    textLight: 'text-purple-300',
    ringFocus: 'focus:ring-purple-500',
    btnBg: 'bg-purple-600 hover:bg-purple-500',
  },
};

function getRuleLabel(ruleId: string, t: any, config: GameModeConfig): string {
  switch (ruleId) {
    case 'minCards': {
      const minRule = config.rules.find(r => {
        const result = r({ deckCards: [], colors: [] } as any, 'en');
        return result.ruleId === 'minCards';
      });
      const count = minRule ? (config.modeId === 'mousequetaires' ? 100 : 60) : 60;
      return t.gameModes.validatorRuleMinCards.replace('{count}', String(count));
    }
    case 'maxCopies':
      return t.gameModes.validatorRuleMaxCopies.replace('{count}', '4');
    case 'singleton':
      return t.gameModes.validatorRuleSingleton;
    case 'maxColors': {
      const count = config.modeId === 'budget' || config.modeId === 'core' || config.modeId === 'infinity' ? 2 : 3;
      return t.gameModes.validatorRuleMaxColors.replace('{count}', String(count));
    }
    case 'rarities':
      return t.gameModes.validatorRuleRarities;
    case 'singleStory':
      return t.gameModes.validatorRuleSingleStory;
    case 'formatLegality': {
      if (config.modeId === 'core') return t.gameModes.validatorRuleCoreLegality;
      return t.gameModes.validatorRuleInfinityLegality;
    }
    case 'mousequetairesReserve':
      return t.gameModes.validatorRuleMousequetairesReserve;
    case 'mousequetairesColors':
      return t.gameModes.validatorRuleMousequetairesColors;
    case 'bannedCards':
      return t.gameModes.validatorRuleBannedCards;
    case 'coconutCopies':
      return t.gameModes.validatorRuleCoconutCopies;
    case 'coconutInks':
      return t.gameModes.validatorRuleCoconutInks;
    default:
      return ruleId;
  }
}

function getRuleDetails(rule: ValidationRuleResult, t: any): string[] {
  if (rule.passed || !rule.detail) return [];

  const items = rule.detail.split(', ');

  switch (rule.ruleId) {
    case 'minCards': {
      const [current, required] = rule.detail.split('/');
      return [t.gameModes.validatorRuleMinCardsDetail
        .replace('{current}', current)
        .replace('{required}', required)];
    }
    case 'maxCopies':
      return items;
    case 'singleton':
      return items;
    case 'maxColors': {
      const [current, max] = rule.detail.split('/');
      return [t.gameModes.validatorRuleMaxColorsDetail
        .replace('{current}', current)
        .replace('{max}', max)];
    }
    case 'rarities':
      return items;
    case 'singleStory': {
      return items;
    }
    case 'formatLegality':
      return items;
    case 'mousequetairesReserve':
      return rule.detail.split(' | ');
    case 'mousequetairesColors':
      return items;
    case 'bannedCards':
      return items;
    case 'coconutCopies':
      return items;
    case 'coconutInks':
      return rule.detail.split(' | ').map((part) => {
        if (part.includes('/')) {
          const [current, max] = part.split('/');
          return t.gameModes.validatorRuleMaxColorsDetail.replace('{current}', current).replace('{max}', max);
        }
        return t.gameModes.validatorRuleCoconutInkMissing.replace('{ink}', t.color?.[part] ?? part);
      });
    default:
      return [rule.detail];
  }
}

export function GameModeDeckValidator({ config: configProp, colorTheme, infoNote, compact, deckExtra, missingConfigMessage }: GameModeDeckValidatorProps) {
  const { isAuthenticated } = useAuth();
  const { t, language } = useLanguage();
  const theme = themeClasses[colorTheme];
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: decksData, isLoading: isLoadingDecks } = useQuery({
    queryKey: ['user-decks-validator'],
    queryFn: () => deckService.getAllDecks({ limit: 500, kind: 'DECK' }),
    enabled: isAuthenticated,
  });

  const { data: deckWithCards, isLoading: isLoadingDeck } = useQuery({
    queryKey: ['deck-validate', selectedDeckId, language],
    queryFn: () => deckService.getDeckById(selectedDeckId, language),
    enabled: !!selectedDeckId,
  });

  const config = deckWithCards
    ? (typeof configProp === 'function' ? configProp(deckWithCards) : configProp)
    : undefined;
  const validationResult = deckWithCards && config
    ? validateDeckForGameMode(deckWithCards, config, language)
    : null;

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className={compact ? 'bg-gray-900/50 rounded-lg p-4 mt-4' : 'bg-gray-800 rounded-xl border border-gray-700 mt-8'}>
        {compact ? (
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <ClipboardCheck className={`w-4 h-4 ${theme.textAccent}`} />
            {t.gameModes.validatorTitle}
          </h3>
        ) : (
          <div className={`bg-gradient-to-r ${theme.gradientFrom} ${theme.gradientTo} p-6 rounded-t-xl`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <ClipboardCheck className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">{t.gameModes.validatorTitle}</h2>
            </div>
          </div>
        )}
        <div className={compact ? 'text-center' : 'p-6 text-center'}>
          <LogIn className={`w-12 h-12 ${theme.textAccent} mx-auto mb-4`} />
          <h3 className="text-lg font-semibold text-white mb-2">{t.gameModes.validatorLoginRequired}</h3>
          <p className="text-gray-400 mb-4">{t.gameModes.validatorLoginDescription}</p>
          <Link
            to="/login"
            className={`inline-flex items-center gap-2 px-6 py-3 ${theme.btnBg} text-white rounded-lg transition-colors font-medium`}
          >
            <LogIn className="w-4 h-4" />
            {t.gameModes.validatorLoginButton}
          </Link>
        </div>
      </div>
    );
  }

  const decks = decksData?.decks ?? [];

  return (
    <div className={compact ? 'bg-gray-900/50 rounded-lg p-4 mt-4' : 'bg-gray-800 rounded-xl border border-gray-700 mt-8'}>
      {/* Header */}
      {compact ? (
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <ClipboardCheck className={`w-4 h-4 ${theme.textAccent}`} />
          {t.gameModes.validatorTitle}
        </h3>
      ) : (
        <div className={`bg-gradient-to-r ${theme.gradientFrom} ${theme.gradientTo} p-6 rounded-t-xl`}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white">{t.gameModes.validatorTitle}</h2>
          </div>
        </div>
      )}

      <div className={compact ? '' : 'p-6'}>
        {/* Loading decks */}
        {isLoadingDecks && (
          <div className="flex items-center justify-center gap-2 text-gray-400 py-8">
            <Loader2 className="w-5 h-5 animate-spin" />
            {t.gameModes.validatorLoading}
          </div>
        )}

        {/* No decks */}
        {!isLoadingDecks && decks.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">{t.gameModes.validatorNoDecks}</p>
            <Link
              to="/decks"
              className={`inline-flex items-center gap-2 px-4 py-2 ${theme.btnBg} text-white rounded-lg transition-colors text-sm font-medium`}
            >
              {t.gameModes.validatorCreateDeck}
            </Link>
          </div>
        )}

        {/* Deck selector */}
        {!isLoadingDecks && decks.length > 0 && (
          <>
            <div className="relative mb-6" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-left cursor-pointer ${theme.ringFocus} focus:ring-2 focus:outline-none flex items-center gap-3`}
              >
                {selectedDeckId ? (
                  (() => {
                    const selected = decks.find(d => d.id === selectedDeckId);
                    if (!selected) return <span className="text-gray-400">{t.gameModes.validatorSelectDeck}</span>;
                    return (
                      <>
                        <ColorIcons colors={selected.colors} size="sm" />
                        <span className="text-white truncate">{selected.name}</span>
                      </>
                    );
                  })()
                ) : (
                  <span className="text-gray-400">{t.gameModes.validatorSelectDeck}</span>
                )}
                <ChevronDown className={`w-5 h-5 text-gray-400 ml-auto flex-shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {dropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-gray-900 border border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                  {decks.map((deck) => (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => {
                        setSelectedDeckId(deck.id);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-800 transition-colors ${
                        deck.id === selectedDeckId ? 'bg-gray-800' : ''
                      }`}
                    >
                      <ColorIcons colors={deck.colors} size="sm" />
                      <span className="text-white text-sm truncate">{deck.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Loading deck data */}
            {selectedDeckId && isLoadingDeck && (
              <div className="flex items-center justify-center gap-2 text-gray-400 py-6">
                <Loader2 className="w-5 h-5 animate-spin" />
                {t.gameModes.validatorValidating}
              </div>
            )}

            {/* Mode-specific controls for the selected deck */}
            {deckWithCards && deckExtra && <div className="mb-4">{deckExtra(deckWithCards)}</div>}

            {deckWithCards && !config && missingConfigMessage && (
              <p className="text-sm text-gray-400 mb-4">{missingConfigMessage}</p>
            )}

            {/* Validation results */}
            {validationResult && config && (
              <div className="space-y-3">
                {/* Summary banner */}
                <div className={`rounded-lg border p-4 ${
                  validationResult.allPassed
                    ? 'bg-green-900/20 border-green-500/30'
                    : 'bg-red-900/20 border-red-500/30'
                }`}>
                  <div className="flex items-center gap-3">
                    {validationResult.allPassed ? (
                      <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-400 flex-shrink-0" />
                    )}
                    <span className={`font-semibold ${
                      validationResult.allPassed ? 'text-green-300' : 'text-red-300'
                    }`}>
                      {validationResult.allPassed
                        ? t.gameModes.validatorValid
                        : t.gameModes.validatorInvalid}
                    </span>
                  </div>
                </div>

                {/* Individual rules */}
                {validationResult.rules.map((rule) => (
                  <div key={rule.ruleId} className="bg-gray-900/50 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                      {rule.passed ? (
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                      )}
                      <span className={`text-sm font-medium ${rule.passed ? 'text-gray-300' : 'text-red-300'}`}>
                        {getRuleLabel(rule.ruleId, t, config)}
                      </span>
                    </div>
                    {!rule.passed && rule.detail && (
                      <ul className="mt-2 ml-8 space-y-1">
                        {getRuleDetails(rule, t).map((item, i) => (
                          <li key={i} className="text-xs text-red-400/80">
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Info note */}
        {infoNote && (
          <div className={`flex items-start gap-3 mt-4 p-3 rounded-lg ${theme.bgAccent} border ${theme.borderAccent}`}>
            <Info className={`w-4 h-4 ${theme.textLight} flex-shrink-0 mt-0.5`} />
            <p className={`text-xs ${theme.textLight}`}>{infoNote}</p>
          </div>
        )}
      </div>
    </div>
  );
}

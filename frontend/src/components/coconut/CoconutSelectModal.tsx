import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, TreePalm, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { COCONUT_CARDS, COCONUT_INKS } from '../../constants/coconut';
import { CoconutCardTile } from './CoconutCardTile';
import { useCoconutCharacterCards } from './useCoconutCharacterCards';

interface CoconutSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedKey: string | null | undefined;
  suggestedKey?: string;
  onSelect: (key: string | null) => void;
  isSaving?: boolean;
}

/** Pick the deck's Coconut card (Format Coconut), grouped by ink. */
export function CoconutSelectModal({ isOpen, onClose, selectedKey, suggestedKey, onSelect, isSaving }: CoconutSelectModalProps) {
  const { t, language } = useLanguage();
  const { data: cardsByKey } = useCoconutCharacterCards(language, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const optionClass = (selected: boolean) =>
    `relative w-full rounded-lg border p-3 transition-colors disabled:opacity-60 ${
      selected ? 'border-amber-400 bg-amber-500/10' : 'border-gray-700 bg-gray-900/50 hover:border-gray-500'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-4xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="coconut-modal-title"
      >
        <div className="flex items-start justify-between gap-4 p-5 border-b border-gray-700">
          <div>
            <h2 id="coconut-modal-title" className="text-lg font-bold text-white flex items-center gap-2">
              <TreePalm className="w-5 h-5 text-amber-400" />
              {t.decks.coconutModalTitle}
            </h2>
            <p className="text-sm text-gray-400 mt-1">{t.decks.coconutModalSubtitle}</p>
            <Link to="/game-modes/coconut" className="text-xs text-amber-400 hover:text-amber-300 underline">
              {t.decks.coconutRulesLink}
            </Link>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white" aria-label={t.common.close}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => onSelect(null)}
            className={`${optionClass(!selectedKey)} text-sm text-gray-300 text-left`}
          >
            {t.decks.coconutNone}
            {!selectedKey && <Check className="absolute top-3 right-3 w-4 h-4 text-amber-400" />}
          </button>

          {COCONUT_INKS.map((ink) => (
            <div key={ink}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                {t.color[ink as keyof typeof t.color] ?? ink}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {COCONUT_CARDS.filter((c) => c.ink === ink).map((coconut) => {
                  const selected = coconut.key === selectedKey;
                  return (
                    <button
                      key={coconut.key}
                      type="button"
                      disabled={isSaving}
                      onClick={() => onSelect(coconut.key)}
                      className={optionClass(selected)}
                    >
                      <CoconutCardTile
                        coconut={coconut}
                        card={cardsByKey?.[coconut.key]}
                        language={language}
                        compact
                        badge={coconut.key === suggestedKey && !selected ? t.decks.coconutSuggested : undefined}
                      />
                      {selected && <Check className="absolute top-3 right-3 w-4 h-4 text-amber-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

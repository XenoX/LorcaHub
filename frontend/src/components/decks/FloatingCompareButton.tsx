import { useNavigate } from 'react-router-dom';
import { useDeckCompare } from '../../contexts/DeckCompareContext';
import { useLanguage } from '../../i18n/LanguageContext';

export function FloatingCompareButton() {
  const { selectedDecks, clearSelection } = useDeckCompare();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (selectedDecks.length !== 2) {
    return null; // Only show when exactly 2 decks selected
  }

  const handleCompare = () => {
    const [deck1Id, deck2Id] = selectedDecks;
    navigate(`/decks/compare?deck1=${deck1Id}&deck2=${deck2Id}`);
  };

  return (
    <div className="fixed bottom-8 right-8 z-50 animate-scale-in">
      <div className="flex flex-col gap-2 items-end">
        {/* Selected badge */}
        <div className="bg-gray-800 rounded-lg px-4 py-2 shadow-xl border border-purple-500/50 flex items-center gap-2">
          <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-white font-medium text-sm">{t.decks.compare.twoDecksSelected}</span>
        </div>

        {/* Buttons row */}
        <div className="flex gap-2">
          {/* Clear selection button */}
          <button
            onClick={clearSelection}
            className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all shadow-xl flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            {t.decks.compare.clear}
          </button>

          {/* Compare button */}
          <button
            onClick={handleCompare}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-2xl flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            {t.decks.compare.compareButton}
          </button>
        </div>
      </div>
    </div>
  );
}

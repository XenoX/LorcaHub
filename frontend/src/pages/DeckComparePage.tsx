import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DeckCompareView } from '../components/decks/DeckCompareView';
import { DeckCompareProvider, useDeckCompare } from '../contexts/DeckCompareContext';

function DeckComparePageContent() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { clearSelection } = useDeckCompare();

  const handleBack = () => {
    clearSelection();
    navigate(-1);
  };

  const deck1Id = searchParams.get('deck1');
  const deck2Id = searchParams.get('deck2');

  // Fetch both decks
  const { data: deck1, isLoading: isLoading1, error: error1 } = useQuery({
    queryKey: ['deck', deck1Id, language],
    queryFn: () => deckService.getDeckById(deck1Id!, language),
    enabled: !!deck1Id,
  });

  const { data: deck2, isLoading: isLoading2, error: error2 } = useQuery({
    queryKey: ['deck', deck2Id, language],
    queryFn: () => deckService.getDeckById(deck2Id!, language),
    enabled: !!deck2Id,
  });

  const isLoading = isLoading1 || isLoading2;
  const hasError = error1 || error2 || !deck1Id || !deck2Id;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <SEO
        title={t.seo.deckCompare.title}
        description={t.seo.deckCompare.description}
        path="/decks/compare"
        keywords={t.seo.deckCompare.keywords}
      />
      <Header />

      <div className="container mx-auto px-4 md:px-0 py-8 flex-1">
        {/* Back button */}
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {t.common.cancel || 'Retour'}
        </button>

        {/* Header */}
        <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-8">
          {t.decks.compare.title || 'Comparaison de decks'}
        </h1>

        {/* Content */}
        {isLoading ? (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        ) : hasError || !deck1 || !deck2 ? (
          <div className="text-center py-16">
            <div className="text-gray-400 text-xl mb-4">
              {t.decks.compare.errorLoading || 'Erreur lors du chargement des decks'}
            </div>
            <button
              onClick={handleBack}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
            >
              {t.common.cancel || 'Retour'}
            </button>
          </div>
        ) : (
          <DeckCompareView deck1={deck1} deck2={deck2} />
        )}
      </div>

      <Footer />
    </div>
  );
}

// Wrapper component with DeckCompareProvider
export function DeckComparePage() {
  return (
    <DeckCompareProvider>
      <DeckComparePageContent />
    </DeckCompareProvider>
  );
}

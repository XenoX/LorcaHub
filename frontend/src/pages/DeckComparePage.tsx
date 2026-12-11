import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DeckCompareView } from '../components/decks/DeckCompareView';
import { PageTitle } from '../components/common/PageHeader';
import { ChevronLeft, GitCompareArrows } from 'lucide-react';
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
    <div className="min-h-screen page-bg flex flex-col">
      <SEO
        title={t.seo.deckCompare.title}
        description={t.seo.deckCompare.description}
        path="/decks/compare"
        keywords={t.seo.deckCompare.keywords}
      />
      <Header />

      <div className="container mx-auto px-4 py-8 flex-1">
        {/* Back link + page title */}
        <button
          onClick={handleBack}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
        >
          <ChevronLeft className="w-4 h-4" />
          {t.common.back}
        </button>
        <div className="mb-8">
          <PageTitle icon={GitCompareArrows} title={t.decks.compare.title} subtitle={t.decks.compare.subtitle} />
        </div>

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
              {t.common.back}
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

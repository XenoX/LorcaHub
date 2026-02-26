import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { deckService } from '../services/deckService';
import { DeckFormat } from '../types/deck.types';
import {
  parseDeckFromUrlImport,
  detectDeckColorsFromResults,
  detectDeckFormatFromResults,
  generateDeckName,
  type CardSearchResult,
  type ColorTranslations,
} from '../utils/deckImport';
import { CheckCircle, XCircle, Loader2, AlertTriangle, ArrowLeft } from 'lucide-react';

export function DeckImportPage() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const data = searchParams.get('data');
  const nameParam = searchParams.get('name');

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [cards, setCards] = useState<CardSearchResult[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [deckName, setDeckName] = useState(nameParam || '');

  const colorTranslations = t.color as ColorTranslations;

  const parseDeck = useCallback(async () => {
    if (!data) return;
    setLoading(true);
    try {
      const result = await parseDeckFromUrlImport(data, language);
      setCards(result.cards);
      setErrors(result.errors);
    } catch {
      setErrors(['Failed to parse deck data']);
    } finally {
      setLoading(false);
    }
  }, [data, language]);

  useEffect(() => {
    parseDeck();
  }, [parseDeck]);

  const foundCards = cards.filter(c => c.found);
  const notFoundCards = cards.filter(c => !c.found);

  const handleCreate = async () => {
    if (foundCards.length === 0) return;
    setCreating(true);

    try {
      const colors = detectDeckColorsFromResults(cards);
      const formatStr = detectDeckFormatFromResults(cards);
      const format = formatStr === 'CORE' ? DeckFormat.CORE : DeckFormat.INFINITY;
      const finalName = deckName.trim() || await generateDeckName(cards, colorTranslations);

      const deck = await deckService.createDeck({
        name: finalName,
        format,
        colors,
      });

      await deckService.addCardsToDeckBatch(
        deck.id,
        foundCards.map(c => ({ cardId: c.cardId, quantity: c.quantity }))
      );

      navigate(`/decks/${deck.id}`);
    } catch {
      setErrors(prev => [...prev, 'Failed to create deck. Please try again.']);
      setCreating(false);
    }
  };

  if (!data) {
    return (
      <>
        <SEO
          title={t.developers.importPage.title}
          description={t.seo.deckImport?.description || ''}
          path="/decks/import"
        />
        <div className="min-h-screen bg-gray-900 flex flex-col">
          <Header />
          <main className="flex-1 flex items-center justify-center px-4">
            <div className="text-center max-w-md">
              <AlertTriangle className="w-16 h-16 text-amber-400 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-white mb-2">{t.developers.importPage.noData}</h1>
              <Link
                to="/decks"
                className="inline-flex items-center gap-2 mt-4 text-purple-400 hover:text-purple-300 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.developers.importPage.cancel}
              </Link>
            </div>
          </main>
          <Footer />
        </div>
      </>
    );
  }

  return (
    <>
      <SEO
        title={t.developers.importPage.title}
        description={t.seo.deckImport?.description || ''}
        path="/decks/import"
      />
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-xl">
              <h1 className="text-2xl font-bold text-white mb-6 text-center">
                {t.developers.importPage.title}
              </h1>

              {loading ? (
                <div className="flex flex-col items-center gap-3 py-8">
                  <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
                  <p className="text-gray-400">{t.developers.importPage.loading}</p>
                </div>
              ) : (
                <>
                  {/* Deck name */}
                  <div className="mb-4">
                    <label className="block text-sm text-gray-400 mb-1">
                      {t.developers.importPage.deckName}
                    </label>
                    <input
                      type="text"
                      value={deckName}
                      onChange={e => setDeckName(e.target.value)}
                      placeholder={t.developers.importPage.deckNamePlaceholder}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                      maxLength={60}
                    />
                  </div>

                  {/* Summary */}
                  <div className={`rounded-lg px-4 py-3 mb-4 text-sm font-medium ${
                    notFoundCards.length === 0
                      ? 'bg-green-900/30 border border-green-700 text-green-300'
                      : 'bg-amber-900/30 border border-amber-700 text-amber-300'
                  }`}>
                    {notFoundCards.length === 0
                      ? t.developers.importPage.allCardsFound
                      : t.developers.importPage.cardsFound
                          .replace('{found}', String(foundCards.length))
                          .replace('{total}', String(cards.length))
                    }
                  </div>

                  {/* Card list */}
                  <div className="max-h-80 overflow-y-auto mb-4 space-y-1">
                    {cards.map((card, i) => (
                      <div
                        key={i}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm ${
                          card.found
                            ? 'text-gray-200'
                            : 'text-red-400 bg-red-900/20'
                        }`}
                      >
                        {card.found ? (
                          <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                        )}
                        <span className="font-medium">{card.quantity}x</span>
                        <span className="truncate">{card.name}</span>
                      </div>
                    ))}
                  </div>

                  {/* Errors */}
                  {errors.length > 0 && (
                    <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 mb-4">
                      <ul className="text-xs text-red-400 space-y-1">
                        {errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3">
                    <Link
                      to="/decks"
                      className="flex-1 text-center px-4 py-2.5 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 transition text-sm font-medium"
                    >
                      {t.developers.importPage.cancel}
                    </Link>
                    <button
                      onClick={handleCreate}
                      disabled={creating || foundCards.length === 0}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition text-sm font-medium flex items-center justify-center gap-2"
                    >
                      {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                      {creating ? t.developers.importPage.creating : t.developers.importPage.createDeck}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}

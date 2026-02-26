import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useProxy, type ProxyCard } from '../../contexts/ProxyContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { cardService } from '../../services/cardService';
import { generateProxyPDF, type PaperSize } from '../../utils/pdfGenerator';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface DeckModeConfig {
  deckName: string;
  allCards: ProxyCard[];
  missingCards: ProxyCard[];
  hasMissingCards: boolean;
}

interface ProxyModalProps {
  isOpen: boolean;
  onClose: () => void;
  deckMode?: DeckModeConfig;
}

export function ProxyModal({ isOpen, onClose, deckMode }: ProxyModalProps) {
  const { selectedCards, updateQuantity, removeCard, getTotalCards, setCards } = useProxy();
  const { t, language } = useLanguage();
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfGenerated, setPdfGenerated] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const previousCardsRef = useRef<ProxyCard[] | null>(null);
  const wasOpenRef = useRef(false);
  const lastOnlyMissingRef = useRef(false);

  // Initialize cards when in deck mode
  useEffect(() => {
    if (isOpen && deckMode) {
      // Store previous cards only when first opening
      if (!wasOpenRef.current) {
        previousCardsRef.current = [...selectedCards];
        wasOpenRef.current = true;
        // Set initial cards
        const cardsToSet = onlyMissing ? deckMode.missingCards : deckMode.allCards;
        setCards(cardsToSet);
        lastOnlyMissingRef.current = onlyMissing;
      } else if (onlyMissing !== lastOnlyMissingRef.current) {
        // Only update cards when onlyMissing checkbox changes
        const cardsToSet = onlyMissing ? deckMode.missingCards : deckMode.allCards;
        setCards(cardsToSet);
        lastOnlyMissingRef.current = onlyMissing;
      }
    }
  }, [isOpen, deckMode, onlyMissing, setCards, selectedCards]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen && wasOpenRef.current && previousCardsRef.current !== null) {
      // Restore previous cards when closing deck mode
      setCards(previousCardsRef.current);
      previousCardsRef.current = null;
      wasOpenRef.current = false;
      lastOnlyMissingRef.current = false;
      setOnlyMissing(false);
    }
  }, [isOpen, setCards]);

  // Fetch card details for all selected cards
  const cardIds = selectedCards.map((sc) => sc.cardId);
  const { data: cards, isLoading } = useQuery({
    queryKey: ['proxyCards', cardIds],
    queryFn: async () => {
      const cardPromises = cardIds.map((id) => cardService.getCardById(id, language));
      return Promise.all(cardPromises);
    },
    enabled: isOpen && cardIds.length > 0,
  });

  // Clean up PDF URL when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPdfGenerated(false);
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
        setPdfUrl(null);
      }
    }
  }, [isOpen, pdfUrl]);

  const handleGeneratePDF = async () => {
    if (!cards) return;

    setIsGenerating(true);
    try {
      // Prepare card data with quantities
      const cardsWithQuantities = cards.map((card) => {
        const selectedCard = selectedCards.find((sc) => sc.cardId === card.id);
        return {
          card,
          quantity: selectedCard?.quantity || 1,
        };
      });

      // Generate PDF
      const pdfBytes = await generateProxyPDF(cardsWithQuantities, paperSize);

      // Create blob and URL (convert to ArrayBuffer for compatibility)
      const arrayBuffer = pdfBytes.buffer.slice(0) as ArrayBuffer;
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      setPdfUrl(url);
      setPdfGenerated(true);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert(t.proxy?.errorGenerating || 'Erreur lors de la génération du PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!pdfUrl) return;

    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `lorcana-proxies-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  const totalCards = getTotalCards();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75">
      <div className="bg-gray-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
            {t.proxy?.modalTitle || 'Imprimer des Proxies'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center py-12">
              <LoadingSpinner size="lg" text={t.cardList.loading} />
            </div>
          ) : !pdfGenerated ? (
            <>
              {/* Deck mode checkbox for missing cards only */}
              {deckMode && deckMode.hasMissingCards && (
                <div className="mb-4 p-4 bg-amber-900/30 border border-amber-500/50 rounded-lg">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyMissing}
                      onChange={(e) => setOnlyMissing(e.target.checked)}
                      className="w-5 h-5 text-amber-600 bg-gray-700 border-gray-600 rounded focus:ring-amber-500 focus:ring-2"
                    />
                    <div>
                      <span className="text-amber-100 font-medium">
                        {t.proxy?.printOnlyMissing || 'Imprimer uniquement les cartes manquantes'}
                      </span>
                      <span className="ml-2 px-2 py-0.5 bg-amber-600 text-white text-xs font-bold rounded">
                        {deckMode.missingCards.reduce((sum, c) => sum + c.quantity, 0)} {t.proxy?.cardsTotal || 'cartes'}
                      </span>
                    </div>
                  </label>
                </div>
              )}

              {/* Card list with quantity controls */}
              <div className="space-y-4 mb-6">
                {cards?.map((card) => {
                  const selectedCard = selectedCards.find((sc) => sc.cardId === card.id);
                  const quantity = selectedCard?.quantity || 1;
                  const translation = card.translations.find((t) => t.language === language) || card.translations[0];

                  return (
                    <div key={card.id} className="bg-gray-700 rounded-lg p-4 flex items-center gap-4">
                      {/* Card thumbnail */}
                      <img
                        src={translation.imageUrl}
                        alt={translation.fullName}
                        className="w-20 h-28 object-contain rounded"
                      />

                      {/* Card info */}
                      <div className="flex-1">
                        <h3 className="text-white font-semibold">{translation.fullName}</h3>
                        <p className="text-gray-400 text-sm">{translation.version || ''}</p>
                      </div>

                      {/* Quantity controls */}
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => updateQuantity(card.id, quantity - 1)}
                          className="w-8 h-8 bg-gray-600 hover:bg-gray-500 rounded text-white font-bold transition"
                        >
                          −
                        </button>
                        <span className="text-white font-semibold w-8 text-center">{quantity}</span>
                        <button
                          onClick={() => updateQuantity(card.id, quantity + 1)}
                          disabled={quantity >= 99}
                          className="w-8 h-8 bg-gray-600 hover:bg-gray-500 rounded text-white font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      {/* Remove button */}
                      <button
                        onClick={() => removeCard(card.id)}
                        className="text-red-400 hover:text-red-300 transition"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Total */}
              <div className="mb-6 p-4 bg-purple-900/30 border border-purple-500/50 rounded-lg">
                <p className="text-purple-200 text-center">
                  <span className="font-semibold">{totalCards}</span> {t.proxy?.cardsTotal || `carte${totalCards > 1 ? 's' : ''} au total`}
                </p>
              </div>

              {/* Paper size selector */}
              <div className="mb-6">
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t.proxy?.paperSize || 'Format de papier'}
                </label>
                <div className="flex rounded-lg overflow-hidden border border-gray-600">
                  <button
                    onClick={() => setPaperSize('A4')}
                    className={`flex-1 px-4 py-2 text-sm font-medium transition ${
                      paperSize === 'A4'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {t.proxy?.paperA4 || 'A4 (210×297mm)'}
                  </button>
                  <button
                    onClick={() => setPaperSize('LETTER')}
                    className={`flex-1 px-4 py-2 text-sm font-medium transition ${
                      paperSize === 'LETTER'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {t.proxy?.paperLetter || 'US Letter (8.5×11in)'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Printing instructions */
            <div className="space-y-4">
              <div className="p-6 bg-green-900/30 border border-green-500/50 rounded-lg">
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <h3 className="text-green-400 font-bold text-lg">
                    {t.proxy?.pdfReady || 'PDF généré avec succès !'}
                  </h3>
                </div>
              </div>

              <div className="p-6 bg-gray-700 rounded-lg">
                <h4 className="text-white font-bold mb-3">
                  {t.proxy?.instructionsTitle || 'Instructions d\'impression'}
                </h4>
                <div className="space-y-2 text-gray-300 text-sm">
                  <p><strong>1.</strong> {t.proxy?.instruction1 || 'Téléchargez le fichier PDF généré'}</p>
                  <p><strong>2.</strong> {paperSize === 'LETTER'
                    ? (t.proxy?.instruction2Letter || 'Print the document on US Letter paper (8.5×11in)')
                    : (t.proxy?.instruction2A4 || 'Imprimez le document sur du papier A4 (210×297mm)')}</p>
                  <p><strong>3.</strong> {t.proxy?.instruction3 || 'Assurez-vous que l\'échelle d\'impression est à 100% (pas d\'ajustement automatique)'}</p>
                  <p><strong>4.</strong> {t.proxy?.instruction4 || 'Les cartes sont dimensionnées à 63x88mm (taille standard)'}</p>
                  <p><strong>5.</strong> {t.proxy?.instruction5 || 'Découpez soigneusement les cartes en suivant les bordures'}</p>
                  <p><strong>6.</strong> {t.proxy?.instruction6 || 'Pour plus de rigidité, collez les cartes sur du carton ou utilisez des sleeves avec des cartes existantes'}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
          {!pdfGenerated ? (
            <>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
              >
                {t.common.cancel || 'Annuler'}
              </button>
              <button
                onClick={handleGeneratePDF}
                disabled={isGenerating || selectedCards.length === 0}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <LoadingSpinner size="sm" />
                    {t.proxy?.generating || 'Génération...'}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    {t.proxy?.generatePDF || 'Générer PDF'}
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
              >
                {t.common.close || 'Fermer'}
              </button>
              <button
                onClick={handleDownload}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t.proxy?.download || 'Télécharger PDF'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

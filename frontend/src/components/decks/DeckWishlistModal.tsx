import { useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { collectionService } from '../../services/collectionService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import type { DeckCard, DeckCollectionStats } from '../../types/deck.types';

interface DeckWishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  mainDeckCards: DeckCard[];
  collectionStats: DeckCollectionStats;
  language: string;
}

export function DeckWishlistModal({ isOpen, onClose, mainDeckCards, collectionStats, language }: DeckWishlistModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cardsToAdd = useMemo(() => {
    return mainDeckCards.map(dc => {
      const cardInfo = collectionStats.cards.find(c => c.cardId === dc.cardId);
      const totalOwned = cardInfo ? cardInfo.quantityOwned + cardInfo.foilQuantityOwned : 0;
      const missing = Math.max(0, dc.quantity - totalOwned);
      const translation = dc.card.translations?.find(t => t.language === language) || dc.card.translations?.[0];
      const name = translation?.name || dc.cardId;
      const version = translation?.version || '';

      return {
        cardId: dc.cardId,
        name,
        version,
        quantityInDeck: dc.quantity,
        totalOwned,
        missing,
        delta: onlyMissing ? missing : dc.quantity,
      };
    }).filter(c => c.delta > 0);
  }, [mainDeckCards, collectionStats, language, onlyMissing]);

  const totalUnique = cardsToAdd.length;
  const totalCopies = cardsToAdd.reduce((sum, c) => sum + c.delta, 0);

  const handleConfirm = async () => {
    if (cardsToAdd.length === 0) return;
    setIsSubmitting(true);
    try {
      const updates = cardsToAdd.map(c => ({
        cardId: c.cardId,
        delta: c.delta,
        foilDelta: 0,
      }));
      await collectionService.batchUpdateWishlistQuantities(updates);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      showToast(t.decks?.wishlistModal?.success || 'Cards added to wishlist', 'success');
      onClose();
    } catch {
      showToast(t.common?.error || 'Error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start md:items-center justify-center z-50 p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 fixed inset-0 md:static md:max-h-[90vh] md:max-w-2xl md:w-full md:rounded-lg overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 md:p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">{t.decks?.wishlistModal?.title || 'Add to wishlist'}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            {/* Toggle: only missing */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="onlyMissing"
                checked={onlyMissing}
                onChange={(e) => setOnlyMissing(e.target.checked)}
                className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-pink-600 focus:ring-pink-500"
              />
              <label htmlFor="onlyMissing" className="text-sm font-medium text-gray-300 cursor-pointer">
                {t.decks?.wishlistModal?.onlyMissing || 'Add only missing cards'}
              </label>
            </div>

            <div className="border-t border-gray-700" />

            {/* Card list */}
            {cardsToAdd.length > 0 ? (
              <>
                <div className="max-h-80 overflow-y-auto space-y-1">
                  {/* Table header */}
                  <div className="grid grid-cols-12 gap-2 text-xs text-gray-500 font-medium px-2 pb-1 border-b border-gray-700">
                    <div className="col-span-6">{t.decks?.wishlistModal?.cardName || 'Card'}</div>
                    <div className="col-span-2 text-center">{t.decks?.wishlistModal?.owned || 'Owned'}</div>
                    <div className="col-span-2 text-center">{t.decks?.wishlistModal?.quantity || 'In deck'}</div>
                    <div className="col-span-2 text-center">{t.decks?.wishlistModal?.toAdd || 'To add'}</div>
                  </div>
                  {cardsToAdd.map(card => (
                    <div key={card.cardId} className="grid grid-cols-12 gap-2 items-center px-2 py-1.5 rounded hover:bg-gray-700/50">
                      <div className="col-span-6 text-sm text-white truncate">
                        {card.name}
                        {card.version && <span className="text-gray-400"> - {card.version}</span>}
                      </div>
                      <div className="col-span-2 text-center text-sm text-gray-400">{card.totalOwned}</div>
                      <div className="col-span-2 text-center text-sm text-gray-400">{card.quantityInDeck}</div>
                      <div className="col-span-2 text-center text-sm font-semibold text-pink-400">+{card.delta}</div>
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="p-3 bg-gray-700/50 rounded-lg border border-pink-500/30">
                  <span className="text-gray-300 text-sm">
                    {(t.decks?.wishlistModal?.summary || '{count} cards ({total} copies)')
                      .replace('{count}', String(totalUnique))
                      .replace('{total}', String(totalCopies))
                    }
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-400">
                {t.decks?.wishlistModal?.noCards || 'No cards to add'}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
              >
                {t.common?.cancel || 'Cancel'}
              </button>
              <button
                onClick={handleConfirm}
                disabled={isSubmitting || cardsToAdd.length === 0}
                className={`px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                  isSubmitting || cardsToAdd.length === 0
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-90 text-white'
                }`}
              >
                {isSubmitting ? (
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                )}
                {t.decks?.wishlistModal?.confirm || 'Add to wishlist'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

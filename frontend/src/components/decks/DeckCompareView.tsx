import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import type { DeckWithCards } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { compareDeckCards, calculateDeckStats, getManaCurveData } from '../../utils/deckComparison';
import { ColorIcon, sortColors } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';
import type { CardComparison } from '../../utils/deckComparison';
import { CardDetailsModal } from '../cards/CardDetailsModal';

interface DeckCompareViewProps {
  deck1: DeckWithCards;
  deck2: DeckWithCards;
}

type ViewMode = 'differences' | 'common' | 'quantities' | 'stats';

export function DeckCompareView({ deck1, deck2 }: DeckCompareViewProps) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<ViewMode>('differences');
  const [selectedCard, setSelectedCard] = useState<CardComparison['card'] | null>(null);

  // Calculate comparison data
  const comparison = compareDeckCards(deck1, deck2);

  // Filter out any invalid comparisons (where card is undefined)
  const safeComparison = {
    onlyInDeck1: comparison.onlyInDeck1.filter(c => c.card),
    onlyInDeck2: comparison.onlyInDeck2.filter(c => c.card),
    common: comparison.common.filter(c => c.card),
    quantityDiffs: comparison.quantityDiffs.filter(c => c.card),
  };

  const stats1 = calculateDeckStats(deck1);
  const stats2 = calculateDeckStats(deck2);
  const manaCurve1 = getManaCurveData(stats1);
  const manaCurve2 = getManaCurveData(stats2);

  // Card component for rendering a card in the list
  const CardRow = ({ cardComparison, deckSide }: { cardComparison: CardComparison; deckSide?: 'deck1' | 'deck2' }) => {
    const { card, deck1Quantity, deck2Quantity } = cardComparison;

    // Safety check - skip rendering if card is undefined
    if (!card) {
      return null;
    }

    const translation = card?.translations?.[0];

    return (
      <div
        className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg hover:bg-gray-750 transition cursor-pointer"
        onClick={() => card && setSelectedCard(card)}
      >
        {/* Card image */}
        <img
          src={translation?.imageUrl || card?.imageUrl || ''}
          alt={translation?.name || 'Card'}
          className="w-16 h-22 object-cover rounded"
        />

        {/* Card info */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-white">{translation?.name || 'Unknown'}</span>
            {card?.colors && card.colors.length > 0 && (
              <div className="flex gap-1">
                {sortColors(card.colors).map((color) => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
              </div>
            )}
          </div>
          <div className="text-sm text-gray-400">
            {card?.type ? (t.cardTypes?.[card.type as keyof typeof t.cardTypes] || card.type) : 'Unknown'}
            {card?.type === 'ACTION' && translation?.subtypes && translation.subtypes.length > 0 && (
              <span> ({translation.subtypes.join(', ')})</span>
            )}
            {' • '}{t.cardAttributes?.cost || 'Cost'}: {card?.cost ?? 0}
          </div>
        </div>

        {/* Quantities */}
        <div className="flex items-center gap-4 text-lg">
          {deckSide !== 'deck2' && (
            <div className={`w-10 text-center ${deck1Quantity ? 'text-purple-400 font-bold' : 'text-gray-600'}`}>
              {deck1Quantity || '—'}
            </div>
          )}
          {deckSide !== 'deck1' && (
            <div className={`w-10 text-center ${deck2Quantity ? 'text-pink-400 font-bold' : 'text-gray-600'}`}>
              {deck2Quantity || '—'}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Deck headers side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Deck 1 */}
        <div className="bg-gray-800 rounded-lg p-6 border-2 border-purple-500">
          <Link
            to={`/decks/${deck1.id}`}
            className="text-2xl font-bold text-purple-400 hover:text-purple-300 transition flex items-center gap-2 mb-3"
          >
            {deck1.name}
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>
          <div className="flex items-center gap-3 mb-3">
            {deck1.colors.length > 0 && (
              <div className="flex gap-1.5">
                {sortColors(deck1.colors).map((color) => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 text-gray-400">
              <CardStackIcon className="w-4 h-4" />
              <span>{stats1.totalCards}</span>
            </div>
          </div>
          {deck1.archetypes.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {deck1.archetypes.map((archetype) => (
                <span
                  key={archetype}
                  className="px-2 py-0.5 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                >
                  {archetype}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Deck 2 */}
        <div className="bg-gray-800 rounded-lg p-6 border-2 border-pink-500">
          <Link
            to={`/decks/${deck2.id}`}
            className="text-2xl font-bold text-pink-400 hover:text-pink-300 transition flex items-center gap-2 mb-3"
          >
            {deck2.name}
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>
          <div className="flex items-center gap-3 mb-3">
            {deck2.colors.length > 0 && (
              <div className="flex gap-1.5">
                {sortColors(deck2.colors).map((color) => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 text-gray-400">
              <CardStackIcon className="w-4 h-4" />
              <span>{stats2.totalCards}</span>
            </div>
          </div>
          {deck2.archetypes.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {deck2.archetypes.map((archetype) => (
                <span
                  key={archetype}
                  className="px-2 py-0.5 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                >
                  {archetype}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* View mode tabs */}
      <div className="bg-gray-700 rounded-lg p-1 flex flex-wrap gap-1">
        <button
          onClick={() => setViewMode('differences')}
          className={`flex-1 min-w-[120px] px-4 py-3 rounded-md font-semibold transition-all duration-200 ${
            viewMode === 'differences'
              ? 'bg-purple-600 text-white shadow-lg'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          {t.decks.compare.differences || 'Différences'}
        </button>
        <button
          onClick={() => setViewMode('common')}
          className={`flex-1 min-w-[120px] px-4 py-3 rounded-md font-semibold transition-all duration-200 ${
            viewMode === 'common'
              ? 'bg-purple-600 text-white shadow-lg'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          {t.decks.compare.common || 'Communes'} ({safeComparison.common.length})
        </button>
        <button
          onClick={() => setViewMode('quantities')}
          className={`flex-1 min-w-[120px] px-4 py-3 rounded-md font-semibold transition-all duration-200 ${
            viewMode === 'quantities'
              ? 'bg-purple-600 text-white shadow-lg'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          {t.decks.compare.quantityDiffs || 'Quantités'} ({safeComparison.quantityDiffs.length})
        </button>
        <button
          onClick={() => setViewMode('stats')}
          className={`flex-1 min-w-[120px] px-4 py-3 rounded-md font-semibold transition-all duration-200 ${
            viewMode === 'stats'
              ? 'bg-purple-600 text-white shadow-lg'
              : 'text-gray-300 hover:text-white'
          }`}
        >
          {t.decks.compare.stats || 'Statistiques'}
        </button>
      </div>

      {/* Content based on view mode */}
      {viewMode === 'differences' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Only in Deck 1 */}
          <div>
            <h3 className="text-xl font-bold text-purple-400 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
              </svg>
              {t.decks.compare.onlyInDeck1 || 'Uniquement dans Deck 1'} ({safeComparison.onlyInDeck1.length})
            </h3>
            <div className="space-y-2">
              {safeComparison.onlyInDeck1.map((cardComp) => (
                <CardRow key={cardComp.cardId} cardComparison={cardComp} deckSide="deck1" />
              ))}
              {safeComparison.onlyInDeck1.length === 0 && (
                <div className="text-gray-500 text-center py-8">{t.decks.compare.noCards || 'Aucune carte'}</div>
              )}
            </div>
          </div>

          {/* Only in Deck 2 */}
          <div>
            <h3 className="text-xl font-bold text-pink-400 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
              </svg>
              {t.decks.compare.onlyInDeck2 || 'Uniquement dans Deck 2'} ({safeComparison.onlyInDeck2.length})
            </h3>
            <div className="space-y-2">
              {safeComparison.onlyInDeck2.map((cardComp) => (
                <CardRow key={cardComp.cardId} cardComparison={cardComp} deckSide="deck2" />
              ))}
              {safeComparison.onlyInDeck2.length === 0 && (
                <div className="text-gray-500 text-center py-8">{t.decks.compare.noCards || 'Aucune carte'}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'common' && (
        <div>
          <h3 className="text-xl font-bold text-green-400 mb-4">
            {t.decks.compare.commonCards || 'Cartes communes'} ({safeComparison.common.length})
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {safeComparison.common.map((cardComp) => (
              <CardRow key={cardComp.cardId} cardComparison={cardComp} />
            ))}
            {safeComparison.common.length === 0 && (
              <div className="text-gray-500 text-center py-8">{t.decks.compare.noCards || 'Aucune carte'}</div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'quantities' && (
        <div>
          <h3 className="text-xl font-bold text-orange-400 mb-4">
            {t.decks.compare.quantityDifferences || 'Différences de quantité'} ({safeComparison.quantityDiffs.length})
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {safeComparison.quantityDiffs.map((cardComp) => (
              <CardRow key={cardComp.cardId} cardComparison={cardComp} />
            ))}
            {safeComparison.quantityDiffs.length === 0 && (
              <div className="text-gray-500 text-center py-8">{t.decks.compare.noCards || 'Aucune carte'}</div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'stats' && (
        <div className="space-y-6">
          {/* Stats comparison table */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">{t.decks.compare.generalStats || 'Statistiques générales'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Total cards */}
              <div>
                <div className="text-gray-400 text-sm mb-1">{t.decks.compare.totalCards || 'Total de cartes'}</div>
                <div className="flex items-center gap-4">
                  <span className="text-purple-400 font-semibold">{stats1.totalCards}</span>
                  <span className="text-gray-600">vs</span>
                  <span className="text-pink-400 font-semibold">{stats2.totalCards}</span>
                </div>
              </div>

              {/* Unique cards */}
              <div>
                <div className="text-gray-400 text-sm mb-1">{t.decks.compare.uniqueCards || 'Cartes uniques'}</div>
                <div className="flex items-center gap-4">
                  <span className="text-purple-400 font-semibold">{stats1.uniqueCards}</span>
                  <span className="text-gray-600">vs</span>
                  <span className="text-pink-400 font-semibold">{stats2.uniqueCards}</span>
                </div>
              </div>

              {/* Average cost */}
              <div>
                <div className="text-gray-400 text-sm mb-1">{t.decks.compare.averageCost || 'Coût moyen'}</div>
                <div className="flex items-center gap-4">
                  <span className="text-purple-400 font-semibold">{stats1.averageCost.toFixed(2)}</span>
                  <span className="text-gray-600">vs</span>
                  <span className="text-pink-400 font-semibold">{stats2.averageCost.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Cost curve comparison - Vertical grouped bar chart */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">{t.decks.compare.manaCurve || 'Courbe de coût'}</h3>

            {/* Legend */}
            <div className="flex justify-center gap-6 mb-4 max-w-full">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-4 h-4 bg-purple-500 rounded shrink-0" />
                <span className="text-gray-300 text-sm truncate">{deck1.name}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-4 h-4 bg-pink-500 rounded shrink-0" />
                <span className="text-gray-300 text-sm truncate">{deck2.name}</span>
              </div>
            </div>

            {/* Chart */}
            {(() => {
              // Find the range of costs that have cards in at least one deck
              let startIndex = 0;
              let endIndex = manaCurve1.length - 1;

              // Find first index with cards
              while (startIndex < manaCurve1.length &&
                     manaCurve1[startIndex].count === 0 &&
                     (manaCurve2[startIndex]?.count || 0) === 0) {
                startIndex++;
              }

              // Find last index with cards
              while (endIndex >= 0 &&
                     manaCurve1[endIndex].count === 0 &&
                     (manaCurve2[endIndex]?.count || 0) === 0) {
                endIndex--;
              }

              // Get filtered curves
              const filteredCurve1 = manaCurve1.slice(startIndex, endIndex + 1);
              const filteredCurve2 = manaCurve2.slice(startIndex, endIndex + 1);

              const maxCount = Math.max(
                ...filteredCurve1.map(d => d.count),
                ...filteredCurve2.map(d => d.count)
              );
              const barHeight = 128; // Fixed height in pixels for the bar area
              return (
                <div className="overflow-x-auto">
                  <div className="flex items-end justify-between gap-1" style={{ minWidth: `${filteredCurve1.length * 50}px` }}>
                  {filteredCurve1.map((data1, index) => {
                    const data2 = filteredCurve2[index];
                    const height1 = maxCount > 0 ? (data1.count / maxCount) * barHeight : 0;
                    const height2 = maxCount > 0 ? ((data2?.count || 0) / maxCount) * barHeight : 0;

                    return (
                      <div key={data1.cost} className="flex-1 flex flex-col items-center min-w-[50px]">
                        {/* Labels above bars */}
                        <div className="flex gap-0.5 w-full justify-center h-5">
                          <div className="w-5 text-center">
                            {data1.count > 0 && (
                              <span className="text-xs text-purple-300">{data1.count}</span>
                            )}
                          </div>
                          <div className="w-5 text-center">
                            {(data2?.count || 0) > 0 && (
                              <span className="text-xs text-pink-300">{data2?.count}</span>
                            )}
                          </div>
                        </div>
                        {/* Bars container - fixed height */}
                        <div className="flex items-end gap-0.5 w-full justify-center" style={{ height: `${barHeight}px` }}>
                          {/* Deck 1 bar */}
                          <div
                            className="w-5 bg-purple-500 rounded-t transition-all"
                            style={{ height: `${height1}px`, minHeight: data1.count > 0 ? 4 : 0 }}
                          />
                          {/* Deck 2 bar */}
                          <div
                            className="w-5 bg-pink-500 rounded-t transition-all"
                            style={{ height: `${height2}px`, minHeight: (data2?.count || 0) > 0 ? 4 : 0 }}
                          />
                        </div>
                        {/* Cost label */}
                        <div className="flex items-center gap-0.5 mt-2">
                          <Droplet className="w-3 h-3 text-blue-400 fill-blue-400" />
                          <span className="text-gray-400 text-xs">{data1.cost}</span>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Type distribution */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">{t.decks.compare.typeDistribution || 'Distribution par type'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-purple-400 font-semibold mb-3">{deck1.name}</h4>
                <div className="space-y-2">
                  {Object.entries(stats1.typeDistribution).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <span className="text-gray-400">{t.cardTypes?.[type as keyof typeof t.cardTypes] || type}</span>
                      <span className="text-white font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-pink-400 font-semibold mb-3">{deck2.name}</h4>
                <div className="space-y-2">
                  {Object.entries(stats2.typeDistribution).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <span className="text-gray-400">{t.cardTypes?.[type as keyof typeof t.cardTypes] || type}</span>
                      <span className="text-white font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Inkable vs Non-inkable */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold text-white mb-4">{t.decks.compare.inkableDistribution || 'Cartes encrables'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-purple-400 font-semibold mb-3">{deck1.name}</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t.decks.compare.inkable || 'Encrables'}</span>
                    <span className="text-white font-semibold">{stats1.inkableCards}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t.decks.compare.nonInkable || 'Non-encrables'}</span>
                    <span className="text-white font-semibold">{stats1.nonInkableCards}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-pink-400 font-semibold mb-3">{deck2.name}</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t.decks.compare.inkable || 'Encrables'}</span>
                    <span className="text-white font-semibold">{stats2.inkableCards}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t.decks.compare.nonInkable || 'Non-encrables'}</span>
                    <span className="text-white font-semibold">{stats2.nonInkableCards}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtype distribution (for CHARACTER cards) */}
          {(Object.keys(stats1.subtypeDistribution).length > 0 || Object.keys(stats2.subtypeDistribution).length > 0) && (
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">{t.decks.compare.subtypeDistribution || 'Distribution par sous-type'}</h3>
              <div className="space-y-2">
                {/* Get all unique subtypes from both decks */}
                {Array.from(new Set([
                  ...Object.keys(stats1.subtypeDistribution),
                  ...Object.keys(stats2.subtypeDistribution)
                ])).sort().map((subtype) => (
                  <div key={subtype} className="flex items-center justify-center gap-6">
                    <div className="w-16 text-right">
                      <span className="text-purple-400 font-semibold">{stats1.subtypeDistribution[subtype] || 0}</span>
                    </div>
                    <div className="min-w-[150px] text-center">
                      <span className="text-gray-400">{subtype}</span>
                    </div>
                    <div className="w-16 text-left">
                      <span className="text-pink-400 font-semibold">{stats2.subtypeDistribution[subtype] || 0}</span>
                    </div>
                  </div>
                ))}
                {Array.from(new Set([
                  ...Object.keys(stats1.subtypeDistribution),
                  ...Object.keys(stats2.subtypeDistribution)
                ])).length === 0 && (
                  <div className="text-gray-500 text-sm text-center">{t.decks.compare.noSubtypes || 'Aucun sous-type'}</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Card details modal */}
      {selectedCard && (
        <CardDetailsModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      )}
    </div>
  );
}

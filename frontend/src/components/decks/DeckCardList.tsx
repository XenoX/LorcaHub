import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckCard, DeckCollectionStats } from '@/types/deck.types.ts';
import { InkCost } from '../cards/InkCost';
import { CardType } from '@/types/card.types.ts';
import { CardStackIcon } from '../cards/CardStackIcon';
import { DeckStatistics } from './DeckStatistics';
import inkwellIcon from '../../assets/icons/inkwell.svg';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import inkIcon from '../../assets/icons/ink.svg';

interface DeckCardListProps {
  deckCards: DeckCard[];
  onRemoveCard: (cardId: string, removeAll?: boolean) => void;
  onAddCard: (cardId: string) => void;
  newlyAddedCards?: Set<string>;
  collectionStats?: DeckCollectionStats;
}

// Map Lorcana colors to CSS colors
const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24', // yellow-400
  Amethyst: '#A855F7', // purple-500
  Emerald: '#10B981', // green-500
  Ruby: '#EF4444', // red-500
  Sapphire: '#3B82F6', // blue-500
  Steel: '#6B7280', // gray-500
};

function getCardBorderStyle(colors: string[]) {
  if (colors.length === 0) {
    return {
      border: '2px solid #4B5563',
      backgroundColor: '#1F2937' // gray-900
    };
  }

  if (colors.length === 1) {
    const color = COLOR_MAP[colors[0]] || '#4B5563';
    return {
      border: `2px solid ${color}`,
      backgroundColor: '#1F2937' // gray-900
    };
  }

  // Two colors: create gradient
  const color1 = COLOR_MAP[colors[0]] || '#4B5563';
  const color2 = COLOR_MAP[colors[1]] || '#4B5563';
  return {
    border: '2px solid transparent',
    backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${color1}, ${color2})`,
    backgroundOrigin: 'border-box',
    backgroundClip: 'padding-box, border-box',
  };
}

export function DeckCardList({ deckCards, onRemoveCard, onAddCard, newlyAddedCards, collectionStats }: DeckCardListProps) {
  const { t, language } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Create a map for quick lookup of collection stats by cardId
  const collectionMap = new Map(
    collectionStats?.cards.map((c) => [c.cardId, c]) || []
  );

  // Calculate total cards
  const totalCards = deckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0);

  // Calculate basic stats
  const stats = {
    characters: deckCards
      .filter((dc) => dc.card.type === CardType.CHARACTER)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    actions: deckCards
      .filter((dc) => dc.card.type === CardType.ACTION)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    songs: deckCards
      .filter((dc) => dc.card.type === CardType.ACTION && dc.card.subtypes?.some(s => s.toLowerCase() === 'song'))
      .reduce((sum, dc) => sum + dc.quantity, 0),
    items: deckCards
      .filter((dc) => dc.card.type === CardType.ITEM)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    locations: deckCards
      .filter((dc) => dc.card.type === CardType.LOCATION)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    nonInkableCards: deckCards
      .filter((dc) => !dc.card.inkwell)
      .reduce((sum, dc) => sum + dc.quantity, 0),
  };

  // Calculate inkable cards and average cost
  const inkableCards = deckCards
    .filter((dc) => dc.card.inkwell)
    .reduce((sum, dc) => sum + dc.quantity, 0);

  const averageCost = totalCards > 0
    ? (deckCards.reduce((sum, dc) => sum + dc.card.cost * dc.quantity, 0) / totalCards).toFixed(1)
    : '0.0';

  return (
    <div className="bg-gray-800 rounded-lg p-6 border-2 border-gray-700">
      <style>{`
        @keyframes rotateBorder {
          0% {
            --angle: 0deg;
          }
          100% {
            --angle: 360deg;
          }
        }

        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }

        .newly-added-card {
          position: relative;
          border: 2px solid transparent !important;
          background:
            linear-gradient(#1F2937, #1F2937) padding-box,
            conic-gradient(
              from var(--angle, 0deg),
              #FBBF24 0deg,
              #A855F7 90deg,
              #10B981 180deg,
              #EF4444 270deg,
              #FBBF24 360deg
            ) border-box !important;
          animation: rotateBorder 2s linear infinite;
        }
      `}</style>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-white">{t.decks.myDeck}</h2>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="lg:hidden p-2 text-gray-400 hover:text-white transition"
          aria-label={isCollapsed ? 'Expand' : 'Collapse'}
        >
          <svg
            className={`w-5 h-5 transition-transform ${isCollapsed ? '' : 'rotate-180'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M19 9l-7 7-7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <div className={`${isCollapsed ? 'hidden lg:block' : 'block'}`}>
      {/* Stats */}
      <div className="mb-6 p-4 bg-gray-900 rounded-lg">
        <h3 className="text-lg font-semibold text-white mb-3">{t.decks.deckStats}</h3>

        {/* Basic stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1 2xl:grid-cols-2 gap-3 text-sm">
          {/* Total cards */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-400">
              <CardStackIcon className="w-4 h-4" />
              <span>{t.decks.totalCards}</span>
            </div>
            <span
              className={`font-bold ${
                totalCards >= 60 ? 'text-green-400' : 'text-yellow-400'
              }`}
            >
              {totalCards}/60
            </span>
          </div>

          {/* Non-inkable cards */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
              <span className="text-gray-400">{t.decks.nonInkableCards}</span>
            </div>
            <span className="text-white font-semibold">{stats.nonInkableCards}</span>
          </div>

          {/* Characters */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.characters}</span>
            </div>
            <span className="text-white font-semibold">{stats.characters}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.actions}</span>
            </div>
            <span className="text-white font-semibold">
              {stats.songs > 0 ? (
                <>
                  {stats.actions}{' '}
                  <span className="text-purple-400">
                    (♪ {stats.songs})
                  </span>
                </>
              ) : (
                stats.actions
              )}
            </span>
          </div>

          {/* Items */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                <circle cx="12" cy="12" r="3" fill="currentColor"/>
              </svg>
              <span className="text-gray-400">{t.decks.items}</span>
            </div>
            <span className="text-white font-semibold">{stats.items}</span>
          </div>

          {/* Locations */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.locations}</span>
            </div>
            <span className="text-white font-semibold">{stats.locations}</span>
          </div>
        </div>

        {/* Advanced stats toggle button */}
        <button
          onClick={() => setShowAdvancedStats(!showAdvancedStats)}
          className="w-full mt-4 py-2 text-sm text-purple-400 hover:text-purple-300 transition flex items-center justify-center gap-2"
        >
          <span>{showAdvancedStats ? t.decks.hideAdvancedStats : t.decks.showAdvancedStats}</span>
          <svg
            className={`w-4 h-4 transition-transform ${showAdvancedStats ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M19 9l-7 7-7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {/* Advanced stats */}
        {showAdvancedStats && (
          <div className="mt-4 pt-4 border-t border-gray-700 space-y-4">
            {/* Inkable & Average cost */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1 2xl:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src={inkwellIcon} alt="Inkable" className="w-4 h-4" />
                  <span className="text-gray-400">{t.decks.inkableCards}</span>
                </div>
                <span className="text-white font-semibold">{inkableCards}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src={inkIcon} alt="Average cost" className="w-4 h-4" />
                  <span className="text-gray-400">{t.decks.averageCost}</span>
                </div>
                <span className="text-white font-semibold">{averageCost}</span>
              </div>
            </div>

            {/* Shared statistics component */}
            <DeckStatistics deckCards={deckCards} />
          </div>
        )}
      </div>

      {/* Card list */}
      <div className="space-y-2 max-h-[calc(100vh-400px)] overflow-y-auto">
        {deckCards.length === 0 ? (
          <div className="text-center text-gray-400 py-8">{t.decks.noDeckYet}</div>
        ) : (
          <>
            {/* Group cards by type */}
            {[
              { type: CardType.CHARACTER, label: t.cardType.CHARACTER, isSong: false },
              { type: CardType.ITEM, label: t.cardType.ITEM, isSong: false },
              { type: CardType.ACTION, label: t.cardType.ACTION, isSong: false },
              { type: CardType.ACTION, label: t.cardType.SONG, isSong: true },
              { type: CardType.LOCATION, label: t.cardType.LOCATION, isSong: false },
            ].map(({ type, label, isSong }) => {
              const cardsOfType = deckCards
                .filter((dc) => {
                  // Check if card is of the right type
                  if (dc.card.type !== type) return false;

                  // For ACTION type, separate songs from regular actions
                  if (type === CardType.ACTION) {
                    const hasSongSubtype = dc.card.subtypes.some(s => s.toLowerCase() === 'song');
                    return isSong ? hasSongSubtype : !hasSongSubtype;
                  }

                  return true;
                });

              // Group cards by fullName
              const groupedCards = cardsOfType.reduce((acc, dc) => {
                const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                const fullName = translation?.fullName ?? 'Unknown Card';
                if (!acc[fullName]) {
                  acc[fullName] = [];
                }
                acc[fullName].push(dc);
                return acc;
              }, {} as Record<string, typeof cardsOfType>);

              // Sort grouped cards
              const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                // Sort by cost of first card
                if (cardsA[0].card.cost !== cardsB[0].card.cost) {
                  return cardsA[0].card.cost - cardsB[0].card.cost;
                }
                // Then alphabetically by name
                const translationA = cardsA[0].card.translations.find((t) => t.language === language) || cardsA[0].card.translations[0];
                const translationB = cardsB[0].card.translations.find((t) => t.language === language) || cardsB[0].card.translations[0];
                const nameA = translationA?.name ?? 'Unknown Card';
                const nameB = translationB?.name ?? 'Unknown Card';
                return nameA.localeCompare(nameB);
              });

              if (sortedGroups.length === 0) return null;

              return (
                <div key={`${type}-${isSong}`}>
                  {/* Type separator */}
                  <div className="flex items-center gap-2 py-2">
                    <div className="flex-1 h-px bg-gray-600"></div>
                    <span className="text-sm font-semibold text-gray-400 uppercase">{label}</span>
                    <div className="flex-1 h-px bg-gray-600"></div>
                  </div>

                  {/* Cards of this type */}
                  <div className="space-y-2">
                    {sortedGroups.map(([fullName, versions]) => {
                      const totalQuantity = versions.reduce((sum, v) => sum + v.quantity, 0);
                      const firstCard = versions[0];
                      const translation = firstCard.card.translations.find((t) => t.language === language) || firstCard.card.translations[0];
                      const cardName = translation?.name ?? 'Unknown Card';
                      const imageUrl = translation?.imageUrl || firstCard.card.imageUrl;
                      const isExpanded = expandedCards.has(fullName);
                      const hasMultipleVersions = versions.length > 1;

                      const handleMouseEnter = (e: React.MouseEvent) => {
                        setHoveredCard({
                          imageUrl,
                          x: e.clientX,
                          y: e.clientY,
                        });
                      };

                      const handleMouseMove = (e: React.MouseEvent) => {
                        if (hoveredCard && hoveredCard.imageUrl === imageUrl) {
                          setHoveredCard({
                            imageUrl,
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }
                      };

                      const handleMouseLeave = () => {
                        setHoveredCard(null);
                      };

                      const borderStyle = getCardBorderStyle(firstCard.card.colors);
                      const hasNewlyAdded = versions.some(v => newlyAddedCards?.has(v.cardId));

                      // Toggle expansion
                      const toggleExpand = () => {
                        if (!hasMultipleVersions) return;
                        setExpandedCards(prev => {
                          const newSet = new Set(prev);
                          if (newSet.has(fullName)) {
                            newSet.delete(fullName);
                          } else {
                            newSet.add(fullName);
                          }
                          return newSet;
                        });
                      };

                      return (
                        <div key={fullName}>
                          {/* Main card row */}
                          <div
                            className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-850 transition ${
                              hasNewlyAdded ? 'newly-added-card' : ''
                            }`}
                            style={hasNewlyAdded ? undefined : borderStyle}
                          >
                            {/* Expand button (only for multiple versions) */}
                            {hasMultipleVersions && (
                              <button
                                onClick={toggleExpand}
                                className="flex-shrink-0 w-4 h-4 text-gray-400 hover:text-white transition"
                                aria-label={isExpanded ? 'Collapse' : 'Expand'}
                              >
                                <svg
                                  className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path d="M9 5l7 7-7 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </button>
                            )}

                            {/* Ink cost */}
                            <div
                              className="flex-shrink-0 cursor-pointer"
                              onMouseEnter={handleMouseEnter}
                              onMouseMove={handleMouseMove}
                              onMouseLeave={handleMouseLeave}
                            >
                              <InkCost cost={firstCard.card.cost} size="sm" inkwell={firstCard.card.inkwell} />
                            </div>

                            {/* Card name */}
                            <div
                              className="flex-1 min-w-0 cursor-pointer"
                              onMouseEnter={handleMouseEnter}
                              onMouseMove={handleMouseMove}
                              onMouseLeave={handleMouseLeave}
                            >
                              <p className="text-white text-xs font-medium truncate">
                                {cardName}
                              </p>
                              {translation?.version && (
                                <p className="text-gray-400 text-[10px] truncate">
                                  {translation.version}
                                </p>
                              )}
                            </div>

                            {/* Collection status (if available) */}
                            {collectionStats && (() => {
                              // Calculate total owned and required across ALL versions of this card
                              let totalOwned = 0;
                              let totalRequired = 0;

                              for (const version of versions) {
                                const cardCollectionInfo = collectionMap.get(version.cardId);
                                if (cardCollectionInfo) {
                                  totalOwned += cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
                                  totalRequired += cardCollectionInfo.quantityInDeck;
                                }
                              }

                              if (totalRequired === 0) return null;

                              const isFullyOwned = totalOwned >= totalRequired;
                              const isPartiallyOwned = totalOwned > 0 && totalOwned < totalRequired;

                              return (
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  {/* Visual indicator */}
                                  <div
                                    className={`w-5 h-5 flex items-center justify-center text-xs font-bold ${
                                      isFullyOwned
                                        ? 'text-green-400'
                                        : isPartiallyOwned
                                        ? 'text-orange-400'
                                        : 'text-red-400'
                                    }`}
                                    title={`${totalOwned} ${t.decks.owned} / ${totalRequired} ${t.decks.required}`}
                                  >
                                    {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                                  </div>
                                  {/* Quantity owned/required */}
                                  <span className={`text-[10px] font-semibold ${
                                    isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                                  }`}>
                                    {totalOwned}/{totalRequired}
                                  </span>
                                </div>
                              );
                            })()}

                            {/* Quantity controls or total display */}
                            {hasMultipleVersions ? (
                              /* Show only total for multiple versions */
                              <span className={`font-bold text-xs ${totalQuantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                                {totalQuantity}
                              </span>
                            ) : (
                              /* Show quantity controls for single version */
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => onRemoveCard(firstCard.cardId)}
                                  className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                                  aria-label={t.decks.removeCard}
                                >
                                  −
                                </button>
                                <span className={`font-bold w-5 text-center text-xs ${totalQuantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                                  {totalQuantity}
                                </span>
                                <button
                                  onClick={() => onAddCard(firstCard.cardId)}
                                  className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                                  aria-label={t.decks.addCard}
                                  title={t.decks.addCard}
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Expanded versions */}
                          {isExpanded && hasMultipleVersions && (
                            <div className="ml-8 mt-1 space-y-1">
                              {versions.map((deckCard) => {
                                const versionTranslation = deckCard.card.translations.find((t) => t.language === language) || deckCard.card.translations[0];
                                const versionImageUrl = versionTranslation?.imageUrl || deckCard.card.imageUrl;
                                const isNewlyAdded = newlyAddedCards?.has(deckCard.cardId);

                                // Map set codes to acronyms
                                const setAcronyms: Record<string, string> = {
                                  '1': 'TFC', '2': 'ROF', '3': 'INK', '4': 'URS', '5': 'SSK',
                                  '6': 'AZS', '7': 'ARI', '8': 'JAF', '9': 'FAB', '10': 'WHI',
                                };

                                const handleVersionMouseEnter = (e: React.MouseEvent) => {
                                  setHoveredCard({
                                    imageUrl: versionImageUrl,
                                    x: e.clientX,
                                    y: e.clientY,
                                  });
                                };

                                const handleVersionMouseMove = (e: React.MouseEvent) => {
                                  if (hoveredCard && hoveredCard.imageUrl === versionImageUrl) {
                                    setHoveredCard({
                                      imageUrl: versionImageUrl,
                                      x: e.clientX,
                                      y: e.clientY,
                                    });
                                  }
                                };

                                const versionBorderStyle = getCardBorderStyle(deckCard.card.colors);

                                return (
                                  <div
                                    key={deckCard.id}
                                    className={`flex items-center gap-2 p-2 rounded-lg bg-gray-850 hover:bg-gray-800 transition ${
                                      isNewlyAdded ? 'newly-added-card' : ''
                                    }`}
                                    style={isNewlyAdded ? undefined : versionBorderStyle}
                                  >
                                    {/* Set code */}
                                    <div
                                      className="flex-shrink-0 text-[10px] text-gray-400 w-12 cursor-pointer"
                                      onMouseEnter={handleVersionMouseEnter}
                                      onMouseMove={handleVersionMouseMove}
                                      onMouseLeave={handleMouseLeave}
                                    >
                                      {deckCard.card.setCode} {setAcronyms[deckCard.card.setCode] || ''}
                                    </div>

                                    {/* Spacer */}
                                    <div className="flex-1"></div>

                                    {/* Collection status for this version (if available) */}
                                    {collectionStats && (() => {
                                      const cardCollectionInfo = collectionMap.get(deckCard.cardId);
                                      if (!cardCollectionInfo) return null;

                                      const totalOwned = cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
                                      const required = cardCollectionInfo.quantityInDeck;
                                      const isFullyOwned = totalOwned >= required;
                                      const isPartiallyOwned = totalOwned > 0 && totalOwned < required;

                                      return (
                                        <div className="flex items-center gap-1.5 flex-shrink-0">
                                          {/* Visual indicator */}
                                          <div
                                            className={`w-5 h-5 flex items-center justify-center text-xs font-bold ${
                                              isFullyOwned
                                                ? 'text-green-400'
                                                : isPartiallyOwned
                                                ? 'text-orange-400'
                                                : 'text-red-400'
                                            }`}
                                            title={`${totalOwned} ${t.decks.owned} / ${required} ${t.decks.required}`}
                                          >
                                            {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                                          </div>
                                          {/* Quantity owned/required */}
                                          <span className={`text-[10px] font-semibold ${
                                            isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                                          }`}>
                                            {totalOwned}/{required}
                                          </span>
                                        </div>
                                      );
                                    })()}

                                    {/* Quantity controls */}
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => onRemoveCard(deckCard.cardId)}
                                        className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                                        aria-label={t.decks.removeCard}
                                      >
                                        −
                                      </button>
                                      <span className={`font-bold w-5 text-center text-xs ${deckCard.quantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                                        {deckCard.quantity}
                                      </span>
                                      <button
                                        onClick={() => onAddCard(deckCard.cardId)}
                                        className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                                        aria-label={t.decks.addCard}
                                        title={t.decks.addCard}
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Card preview on hover */}
      {hoveredCard && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: `${hoveredCard.x + 20}px`,
            top: `${hoveredCard.y - 150}px`,
          }}
        >
          <img
            src={hoveredCard.imageUrl}
            alt="Card preview"
            className="w-64 rounded-lg shadow-2xl"
          />
        </div>
      )}
      </div>
    </div>
  );
}

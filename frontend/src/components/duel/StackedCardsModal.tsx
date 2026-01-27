import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame, HiddenStackedCard } from '../../types/duel.types';
import {
  X,
  Eye,
  Hand,
  Trash,
  LayersPlus,
  Droplet,
  Play,
  ChevronDown,
  ZoomIn,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardImageUrl } from '../../utils/cardImageUtils';
import { DuelCardReference } from './DuelCardReference';

type StackedCard = CardInGame | HiddenStackedCard;

// Check if a stacked card should be displayed as hidden
// - For opponent: card has `hidden: true`
// - For owner: card has `isRevealed: false` (unrevealed boost from deck)
function isHiddenStackedCard(card: StackedCard): boolean {
  // Opponent view: hidden flag is set
  if ('hidden' in card && card.hidden === true) {
    return true;
  }
  // Owner view: card is not revealed (boost from deck not yet looked at)
  if ('isRevealed' in card && card.isRevealed === false) {
    return true;
  }
  return false;
}

// Type guard to check if we have full card data
function hasCardData(card: StackedCard): card is CardInGame {
  return 'card' in card && card.card !== undefined;
}

interface StackedCardsModalProps {
  parentCard: CardInGame;
  isOpen: boolean;
  onClose: () => void;
  onReveal?: (stackedInstanceId: string) => void;
  onMoveToHand?: (stackedInstanceId: string) => void;
  onMoveToDiscard?: (stackedInstanceId: string) => void;
  onMoveToDeck?: (stackedInstanceId: string, position: 'top' | 'bottom' | 'shuffle') => void;
  onMoveToBoard?: (stackedInstanceId: string) => void;
  onMoveToInk?: (stackedInstanceId: string) => void;
  readOnly?: boolean;
}

export function StackedCardsModal({
  parentCard,
  isOpen,
  onClose,
  onReveal,
  onMoveToHand,
  onMoveToDiscard,
  onMoveToDeck,
  onMoveToBoard,
  onMoveToInk,
  readOnly = false,
}: StackedCardsModalProps) {
  const { t, language } = useLanguage();
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [showDeckSubmenu, setShowDeckSubmenu] = useState<string | null>(null);
  const [deckSubmenuPosition, setDeckSubmenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [zoomedCard, setZoomedCard] = useState<{ imageUrl: string; name: string } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  const handleZoomMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: zoomPosition.x,
      initialY: zoomPosition.y,
    };
  };

  const handleZoomMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragRef.current) return;
    const deltaX = e.clientX - dragRef.current.startX;
    const deltaY = e.clientY - dragRef.current.startY;
    setZoomPosition({
      x: dragRef.current.initialX + deltaX,
      y: dragRef.current.initialY + deltaY,
    });
  };

  const handleZoomMouseUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const openZoom = (imageUrl: string, name: string) => {
    setZoomedCard({ imageUrl, name });
    setZoomPosition({ x: 0, y: 0 });
  };

  if (!isOpen) return null;

  const stackedCards = parentCard.stackedCards || [];

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <LayersPlus className="w-5 h-5 text-green-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">{t.duel.stacked.title}</h2>
              <p className="text-sm text-gray-400">
                {t.duel.stacked.under.split('{{card}}')[0]}
                <DuelCardReference
                  cardId={parentCard.card.id}
                  fallbackName={parentCard.card.fullName || parentCard.card.name}
                  imageUrl={parentCard.card.imageUrl}
                  imageUrls={parentCard.card.imageUrls}
                />
                {t.duel.stacked.under.split('{{card}}')[1] || ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {stackedCards.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              {t.duel.stacked.noCards}
            </div>
          ) : (
            <div className="space-y-3">
              {stackedCards.map((stackedCard, index) => {
                const isHidden = isHiddenStackedCard(stackedCard);
                const instanceId = stackedCard.instanceId;
                const isExpanded = expandedCard === instanceId;

                return (
                  <div
                    key={instanceId}
                    className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden"
                  >
                    {/* Card Header */}
                    <div
                      className={`flex items-center gap-3 p-3 ${!readOnly ? 'cursor-pointer hover:bg-gray-750' : ''}`}
                      onClick={!readOnly ? () => setExpandedCard(isExpanded ? null : instanceId) : undefined}
                    >
                      {/* Card preview - cropped */}
                      <div
                        className={`w-12 h-11 relative rounded overflow-hidden border border-gray-600 flex-shrink-0 ${!isHidden && hasCardData(stackedCard) ? 'cursor-pointer group/card' : ''}`}
                        onClick={!isHidden && hasCardData(stackedCard) ? (e) => {
                          e.stopPropagation();
                          openZoom(getCardImageUrl(stackedCard, language), stackedCard.card.fullName || stackedCard.card.name);
                        } : undefined}
                      >
                        {isHidden || !hasCardData(stackedCard) ? (
                          <div className="absolute inset-0 bg-gradient-to-br from-purple-900 to-blue-900 flex items-center justify-center">
                            <span className="text-xs text-gray-400">?</span>
                          </div>
                        ) : (
                          <>
                            <img
                              src={getCardImageUrl(stackedCard, language)}
                              alt={stackedCard.card.fullName || stackedCard.card.name}
                              className="absolute top-0 left-0 w-full"
                              style={{
                                height: '159%',
                                objectFit: 'cover',
                                objectPosition: 'top'
                              }}
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover/card:bg-black/30 transition-colors flex items-center justify-center">
                              <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover/card:opacity-100 transition-opacity" />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Card info */}
                      <div className="flex-1 min-w-0">
                        {isHidden || !hasCardData(stackedCard) ? (
                          <span className="text-gray-400 italic">{t.duel.stacked.hiddenCard}</span>
                        ) : (
                          <DuelCardReference
                            cardId={stackedCard.card.id}
                            fallbackName={stackedCard.card.fullName || stackedCard.card.name}
                            imageUrl={stackedCard.card.imageUrl}
                            imageUrls={stackedCard.card.imageUrls}
                          />
                        )}
                      </div>

                      {/* Position indicator */}
                      <span className="text-xs text-gray-500 px-2 py-1 bg-gray-700 rounded">
                        #{index + 1}
                      </span>

                      {/* Expand arrow - only show if not readOnly */}
                      {!readOnly && (
                        <ChevronDown
                          className={`w-4 h-4 text-gray-400 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </div>

                    {/* Expanded actions - only show if not readOnly */}
                    {isExpanded && !readOnly && (
                      <div className="border-t border-gray-700 p-3 bg-gray-850">
                        <div className="flex flex-wrap gap-2">
                          {/* Reveal button - only for hidden cards */}
                          {isHidden && onReveal && (
                            <button
                              onClick={() => onReveal(instanceId)}
                              className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                              {t.duel.stacked.reveal}
                            </button>
                          )}

                          {/* Move to Hand */}
                          {onMoveToHand && (
                            <button
                              onClick={() => onMoveToHand(instanceId)}
                              className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors"
                            >
                              <Hand className="w-4 h-4" />
                              {t.duel.stacked.toHand}
                            </button>
                          )}

                          {/* Move to Board */}
                          {onMoveToBoard && (
                            <button
                              onClick={() => onMoveToBoard(instanceId)}
                              className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm transition-colors"
                            >
                              <Play className="w-4 h-4" />
                              {t.duel.stacked.toBoard}
                            </button>
                          )}

                          {/* Move to Ink */}
                          {onMoveToInk && (
                            <button
                              onClick={() => onMoveToInk(instanceId)}
                              className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm transition-colors"
                            >
                              <Droplet className="w-4 h-4" />
                              {t.duel.stacked.toInk}
                            </button>
                          )}

                          {/* Move to Deck - with submenu */}
                          {onMoveToDeck && (
                            <div className="relative">
                              <button
                                onClick={(e) => {
                                  if (showDeckSubmenu === instanceId) {
                                    setShowDeckSubmenu(null);
                                    setDeckSubmenuPosition(null);
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setDeckSubmenuPosition({ top: rect.top - 10, left: rect.left });
                                    setShowDeckSubmenu(instanceId);
                                  }
                                }}
                                className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm transition-colors"
                              >
                                <LayersPlus className="w-4 h-4" />
                                {t.duel.stacked.toDeck}
                                <ChevronDown className="w-3 h-3 rotate-180" />
                              </button>
                              {showDeckSubmenu === instanceId && deckSubmenuPosition && createPortal(
                                <div
                                  className="fixed bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[200] w-32"
                                  style={{ top: deckSubmenuPosition.top, left: deckSubmenuPosition.left, transform: 'translateY(-100%)' }}
                                >
                                  <button
                                    onClick={() => { onMoveToDeck(instanceId, 'top'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-t-lg"
                                  >
                                    {t.duel.stacked.top}
                                  </button>
                                  <button
                                    onClick={() => { onMoveToDeck(instanceId, 'bottom'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700"
                                  >
                                    {t.duel.stacked.bottom}
                                  </button>
                                  <button
                                    onClick={() => { onMoveToDeck(instanceId, 'shuffle'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-b-lg"
                                  >
                                    {t.duel.stacked.shuffleIn}
                                  </button>
                                </div>,
                                document.body
                              )}
                            </div>
                          )}

                          {/* Move to Discard */}
                          {onMoveToDiscard && (
                            <button
                              onClick={() => onMoveToDiscard(instanceId)}
                              className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm transition-colors"
                            >
                              <Trash className="w-4 h-4" />
                              {t.duel.stacked.toDiscard}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {t.duel.stacked.close}
          </button>
        </div>
      </div>

      {/* Zoom overlay */}
      {zoomedCard && (
        <div
          className="fixed inset-0 bg-black/40 z-[9999]"
          onClick={() => setZoomedCard(null)}
          onMouseMove={handleZoomMouseMove}
          onMouseUp={handleZoomMouseUp}
          onMouseLeave={handleZoomMouseUp}
        >
          <img
            src={zoomedCard.imageUrl}
            alt={zoomedCard.name}
            className="absolute max-h-[65vh] max-w-[65vw] object-contain rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
            style={{
              left: `calc(50% + ${zoomPosition.x}px)`,
              top: `calc(50% + ${zoomPosition.y}px)`,
              transform: 'translate(-50%, -50%)',
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleZoomMouseDown}
            draggable={false}
          />
        </div>
      )}
    </div>,
    document.body
  );
}

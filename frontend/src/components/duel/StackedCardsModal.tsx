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
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardImageUrl } from '../../utils/cardImageUtils';
import { DuelCardReference } from './DuelCardReference';
import { DuelActionButton } from './DuelActionButton';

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
                            <DuelActionButton
                              onClick={() => onReveal(instanceId)}
                              icon={<Eye className="w-4 h-4" />}
                              label={t.duel.stacked.reveal}
                              color="amber"
                              size="sm"
                            />
                          )}

                          {/* Move to Hand */}
                          {onMoveToHand && (
                            <DuelActionButton
                              onClick={() => onMoveToHand(instanceId)}
                              icon={<Hand className="w-4 h-4" />}
                              label={t.duel.stacked.toHand}
                              color="blue"
                              size="sm"
                            />
                          )}

                          {/* Move to Board */}
                          {onMoveToBoard && (
                            <DuelActionButton
                              onClick={() => onMoveToBoard(instanceId)}
                              icon={<Play className="w-4 h-4" />}
                              label={t.duel.stacked.toBoard}
                              color="green"
                              size="sm"
                            />
                          )}

                          {/* Move to Ink */}
                          {onMoveToInk && (
                            <DuelActionButton
                              onClick={() => onMoveToInk(instanceId)}
                              icon={<Droplet className="w-4 h-4" />}
                              label={t.duel.stacked.toInk}
                              color="cyan"
                              size="sm"
                            />
                          )}

                          {/* Move to Deck - with submenu */}
                          {onMoveToDeck && (
                            <div
                              className="relative"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (showDeckSubmenu === instanceId) {
                                  setShowDeckSubmenu(null);
                                  setDeckSubmenuPosition(null);
                                } else {
                                  setDeckSubmenuPosition({ top: rect.top, left: rect.left });
                                  setShowDeckSubmenu(instanceId);
                                }
                              }}
                            >
                              <DuelActionButton
                                onClick={() => {}}
                                icon={<Layers className="w-4 h-4" />}
                                label={t.duel.stacked.toDeck}
                                color="purple"
                                size="sm"
                                suffix={<ChevronDown className={`w-3 h-3 transition-transform ${showDeckSubmenu === instanceId ? 'rotate-180' : ''}`} />}
                              />
                              {showDeckSubmenu === instanceId && deckSubmenuPosition && createPortal(
                                <div
                                  className="fixed bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[200] w-36"
                                  style={{ top: deckSubmenuPosition.top - 130, left: deckSubmenuPosition.left }}
                                >
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onMoveToDeck(instanceId, 'top'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-t-lg flex items-center gap-2"
                                  >
                                    <ArrowUp className="w-4 h-4 text-purple-400" />
                                    {t.duel.stacked.top}
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onMoveToDeck(instanceId, 'shuffle'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                                  >
                                    <Shuffle className="w-4 h-4 text-purple-400" />
                                    {t.duel.stacked.shuffleIn}
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onMoveToDeck(instanceId, 'bottom'); setShowDeckSubmenu(null); setDeckSubmenuPosition(null); }}
                                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 rounded-b-lg flex items-center gap-2"
                                  >
                                    <ArrowDown className="w-4 h-4 text-purple-400" />
                                    {t.duel.stacked.bottom}
                                  </button>
                                </div>,
                                document.body
                              )}
                            </div>
                          )}

                          {/* Move to Discard */}
                          {onMoveToDiscard && (
                            <DuelActionButton
                              onClick={() => onMoveToDiscard(instanceId)}
                              icon={<Trash className="w-4 h-4" />}
                              label={t.duel.stacked.toDiscard}
                              color="red"
                              size="sm"
                            />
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
          onClick={(e) => { e.stopPropagation(); setZoomedCard(null); }}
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

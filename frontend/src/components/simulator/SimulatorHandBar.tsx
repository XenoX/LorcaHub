import { useState, useRef, useEffect, useCallback } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { Play, Droplet, Trash2, Layers, ArrowUp, Shuffle, ArrowDown, Search } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorHandBarProps {
  hand: CardInGame[];
  onCardClick?: (card: CardInGame) => void;
  onPlayCard?: (card: CardInGame) => void;
  onInkCard?: (card: CardInGame) => void;
  onDiscardCard?: (card: CardInGame) => void;
  onReturnToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'random') => void;
  isMobile?: boolean;
}

function DraggableHandCard({
  card,
  index,
  totalCards,
  isSelected,
  isMobile,
  containerWidth,
  cardWidth,
  onSelect,
  onZoom,
}: {
  card: CardInGame;
  index: number;
  totalCards: number;
  isSelected: boolean;
  isMobile: boolean;
  containerWidth: number;
  cardWidth: number;
  onSelect: (card: CardInGame) => void;
  onZoom: (card: CardInGame) => void;
}) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `hand-${card.instanceId}`,
    data: { card, source: 'hand' },
    disabled: isMobile,
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const imageUrl = translation?.imageUrl || card.card.imageUrl;
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;

  // Fan layout calculation
  const getFanTransform = () => {
    if (totalCards <= 1) return { rotation: 0, spreadX: 0 };

    const normalizedPos = totalCards > 1 ? (index / (totalCards - 1)) * 2 - 1 : 0;

    let maxAngle: number;
    let spread: number;

    if (containerWidth < 500) {
      // Phones: a flatter fan so the outer cards stay on screen
      maxAngle = Math.min(8, totalCards * 1.2);
      spread = 0;
    } else if (containerWidth < 800) {
      maxAngle = Math.min(18, totalCards * 2);
      spread = normalizedPos * 6;
    } else if (containerWidth < 1100) {
      maxAngle = Math.min(15, totalCards * 1.8);
      spread = normalizedPos * 12;
    } else {
      maxAngle = Math.min(12, totalCards * 1.5);
      spread = normalizedPos * 20;
    }

    const rotation = normalizedPos * maxAngle;
    return { rotation, spreadX: spread };
  };

  // Overlap based on card count
  const getOverlap = () => {
    if (totalCards > 14) return 0.80;
    if (totalCards > 11) return 0.75;
    if (totalCards > 8) return 0.70;
    if (totalCards > 5) return 0.65;
    return 0.55;
  };

  const { rotation, spreadX } = getFanTransform();
  const overlap = getOverlap();
  const visibleWidth = cardWidth * (1 - overlap);
  const baseTranslateY = isSelected ? 15 : 35;

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      className="hand-card-visual absolute bottom-0"
      style={{
        width: cardWidth,
        left: `calc(50% + ${(index - (totalCards - 1) / 2) * visibleWidth + spreadX}px - ${cardWidth / 2}px)`,
        zIndex: isSelected ? 50 : index + 1,
        transformOrigin: 'center bottom',
        transform: `translateY(${baseTranslateY}%) rotate(${rotation}deg)`,
        transition: 'transform 0.2s ease-out, z-index 0s',
        opacity: isDragging ? 0.4 : 1,
      }}
    >
      <div className="hand-card-hover-lift relative cursor-pointer" style={{ transition: 'transform 0.2s ease-out' }}>
        <img
          src={imageUrl}
          alt={cardName}
          className={`w-full h-auto rounded-lg shadow-lg select-none ${
            isSelected ? 'ring-2 ring-cyan-400' : ''
          }`}
          draggable={false}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(card);
          }}
        />
        {/* Zoom button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onZoom(card);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-1 right-1 p-1.5 bg-black/70 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity hover:bg-black/90 z-10"
        >
          <Search size={10} className="text-white" />
        </button>
      </div>
    </div>
  );
}

// Card width based on count and container
function getCardWidth(containerWidth: number, totalCards: number): number {
  if (containerWidth < 600) return totalCards > 8 ? 88 : totalCards > 5 ? 104 : 120;
  if (containerWidth < 900) return totalCards > 10 ? 112 : totalCards > 6 ? 128 : 152;
  return totalCards > 12 ? 128 : totalCards > 8 ? 148 : totalCards > 5 ? 172 : 200;
}

const MAX_HAND_HEIGHT = 180;
const MIN_HAND_HEIGHT = 84;

export function SimulatorHandBar({
  hand,
  onCardClick,
  onPlayCard,
  onInkCard,
  onDiscardCard,
  onReturnToDeck,
  isMobile = false,
}: SimulatorHandBarProps) {
  const { t, language } = useLanguage();
  const { setNodeRef: setHandRef, isOver: isHandOver } = useDroppable({ id: 'hand' });
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [previewCard, setPreviewCard] = useState<CardInGame | null>(null);
  const [containerWidth, setContainerWidth] = useState(1000);
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
  const [showDeckSubmenu, setShowDeckSubmenu] = useState(false);

  // Measure container width
  useEffect(() => {
    const measure = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
      setViewportHeight(window.innerHeight);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Deselect when hand changes (card was played/inked/discarded)
  useEffect(() => {
    if (selectedCard && !hand.find((c) => c.instanceId === selectedCard.instanceId)) {
      setSelectedCard(null);
      setShowDeckSubmenu(false);
    }
  }, [hand, selectedCard]);

  const handleSelect = useCallback((card: CardInGame) => {
    if (isMobile && onCardClick) {
      onCardClick(card);
      return;
    }
    setSelectedCard((prev) => {
      if (prev?.instanceId === card.instanceId) return null;
      return card;
    });
    setShowDeckSubmenu(false);
  }, [isMobile, onCardClick]);

  const handleZoom = useCallback((card: CardInGame) => {
    setPreviewCard(card);
  }, []);

  const handlePlay = () => {
    if (selectedCard && onPlayCard) {
      onPlayCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleInk = () => {
    if (selectedCard && onInkCard) {
      onInkCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleDiscard = () => {
    if (selectedCard && onDiscardCard) {
      onDiscardCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleReturnToDeck = (position: 'top' | 'bottom' | 'random') => {
    if (selectedCard && onReturnToDeck) {
      onReturnToDeck(selectedCard, position);
      setSelectedCard(null);
      setShowDeckSubmenu(false);
    }
  };

  // Hand height: 180px on desktop, about a fifth of the screen height on phones and tablets.
  // Cards are shifted down by 35% of their height, about 0.9 x their width stays visible.
  const maxHandHeight = Math.round(Math.min(MAX_HAND_HEIGHT, Math.max(MIN_HAND_HEIGHT, viewportHeight * 0.22)));
  const cardWidth = Math.round(Math.min(getCardWidth(containerWidth, hand.length), maxHandHeight * 1.12));
  const handHeight = hand.length > 0 ? Math.min(maxHandHeight, Math.round(cardWidth * 0.95) + 8) : isMobile ? 36 : 48;

  return (
    <>
      {/* Backdrop to deselect */}
      {selectedCard && !isMobile && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => { setSelectedCard(null); setShowDeckSubmenu(false); }}
        />
      )}

      {/* Action bar (above hand, centered) */}
      {selectedCard && !isMobile && (
        <div
          className="fixed z-[60] pointer-events-auto"
          style={{
            bottom: handHeight + 16,
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          <div className="flex items-center gap-2.5 bg-gray-900/90 backdrop-blur-md rounded-xl px-4 py-2.5 border border-gray-600/50 shadow-2xl">
            {/* Play */}
            <button
              onClick={handlePlay}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-green-500/60 bg-gray-900/80 hover:bg-green-500/20 hover:scale-105 text-green-400 text-sm font-medium transition-all duration-150"
            >
              <Play size={14} />
              {t.simulator?.playCard || 'Play'}
            </button>

            {/* Ink */}
            <button
              onClick={handleInk}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-cyan-500/60 bg-gray-900/80 hover:bg-cyan-500/20 hover:scale-105 text-cyan-400 text-sm font-medium transition-all duration-150"
            >
              <Droplet size={14} />
              {t.simulator?.inkCard || 'Ink'}
            </button>

            {/* Discard */}
            <button
              onClick={handleDiscard}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-red-500/60 bg-gray-900/80 hover:bg-red-500/20 hover:scale-105 text-red-400 text-sm font-medium transition-all duration-150"
            >
              <Trash2 size={14} />
              {t.simulator?.discardCard || 'Discard'}
            </button>

            {/* To Deck */}
            <div className="relative">
              <button
                onClick={() => setShowDeckSubmenu(!showDeckSubmenu)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-purple-500/60 bg-gray-900/80 hover:bg-purple-500/20 hover:scale-105 text-purple-400 text-sm font-medium transition-all duration-150"
              >
                <Layers size={14} />
                {t.simulator?.returnToDeck || 'To Deck'}
              </button>
              {showDeckSubmenu && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-800 border border-gray-600 rounded-lg shadow-xl py-1 min-w-[140px]">
                  <button
                    onClick={() => handleReturnToDeck('top')}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-300 hover:bg-gray-700 transition-colors"
                  >
                    <ArrowUp size={14} />
                    {t.simulator?.deckTop || 'Top'}
                  </button>
                  <button
                    onClick={() => handleReturnToDeck('random')}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-300 hover:bg-gray-700 transition-colors"
                  >
                    <Shuffle size={14} />
                    {t.simulator?.deckRandom || 'Random'}
                  </button>
                  <button
                    onClick={() => handleReturnToDeck('bottom')}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-orange-300 hover:bg-gray-700 transition-colors"
                  >
                    <ArrowDown size={14} />
                    {t.simulator?.deckBottom || 'Bottom'}
                  </button>
                </div>
              )}
            </div>

            {/* Zoom */}
            <button
              onClick={() => selectedCard && handleZoom(selectedCard)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-gray-500/60 bg-gray-900/80 hover:bg-gray-500/20 hover:scale-105 text-gray-300 text-sm font-medium transition-all duration-150"
            >
              <Search size={14} />
              {t.simulator?.zoom || 'Zoom'}
            </button>
          </div>
        </div>
      )}

      {/* Hand area */}
      <div
        ref={(node) => {
          setHandRef(node);
          (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }}
        className={`relative transition-colors ${
          isHandOver && !isMobile ? 'bg-green-400/15 ring-2 ring-green-400/50 ring-inset shadow-[inset_0_0_25px_rgba(74,222,128,0.1)]' : ''
        }`}
        style={{ height: handHeight, zIndex: 40, marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        {hand.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-600 text-sm">{t.simulator?.emptyHand || 'Your hand is empty'}</p>
          </div>
        ) : (
          hand.map((card, index) => (
            <DraggableHandCard
              key={card.instanceId}
              card={card}
              index={index}
              totalCards={hand.length}
              isSelected={selectedCard?.instanceId === card.instanceId}
              isMobile={isMobile}
              containerWidth={containerWidth}
              cardWidth={cardWidth}
              onSelect={handleSelect}
              onZoom={handleZoom}
            />
          ))
        )}

        {/* Hand count badge */}
        {hand.length > 0 && (
          <div className="absolute top-1 left-3 bg-gray-800/80 backdrop-blur-sm rounded-full px-2 py-0.5 text-[10px] text-gray-400 z-[51] pointer-events-none">
            {t.simulator?.hand || 'Hand'}: {hand.length}
          </div>
        )}
      </div>

      {/* Hover lift styles */}
      <style>{`
        .hand-card-visual:hover {
          z-index: 48 !important;
        }
        .hand-card-visual:hover .hand-card-hover-lift {
          transform: translateY(-20px);
        }
      `}</style>

      {/* Card preview modal */}
      {previewCard && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-4"
          onClick={() => setPreviewCard(null)}
        >
          <img
            src={
              previewCard.card.translations.find((tr) => tr.language === language)?.imageUrl ||
              previewCard.card.imageUrl
            }
            alt="Card preview"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

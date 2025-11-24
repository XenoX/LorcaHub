import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useState, useEffect } from 'react';
import type { CardInGame, ScryState, ScryDestination } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorScryPanelProps {
  scryState: ScryState;
  onComplete: () => void;
  onCancel: () => void;
  onMoveCard?: (card: CardInGame, destination: ScryDestination) => void;
}

interface DestinationChoice {
  id: ScryDestination;
  label: string;
  icon: string;
  color: string;
}

// Hook to detect mobile
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768); // md breakpoint
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

// Modal for choosing destination on mobile
function DestinationModal({
  card,
  currentSource,
  onSelect,
  onClose,
}: {
  card: CardInGame;
  currentSource: ScryDestination;
  onSelect: (destination: ScryDestination) => void;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  // Get available destinations (exclude current source)
  const getDestinations = (): DestinationChoice[] => {
    const allDestinations: DestinationChoice[] = [
      {
        id: 'viewed',
        label: t.simulator?.scryViewedCards || 'Cartes à trier',
        icon: '📋',
        color: 'bg-yellow-500',
      },
      {
        id: 'hand',
        label: t.simulator?.scryToHand || 'Main',
        icon: '✋',
        color: 'bg-green-500',
      },
      {
        id: 'top',
        label: t.simulator?.scryToTop || 'Dessus du deck',
        icon: '⬆️',
        color: 'bg-blue-500',
      },
      {
        id: 'bottom',
        label: t.simulator?.scryToBottom || 'Dessous du deck',
        icon: '⬇️',
        color: 'bg-orange-500',
      },
      {
        id: 'ink',
        label: t.simulator?.scryToInk || 'Encre',
        icon: '💧',
        color: 'bg-cyan-500',
      },
      {
        id: 'discard',
        label: t.simulator?.scryToDiscard || 'Défausse',
        icon: '🗑️',
        color: 'bg-red-500',
      },
    ];

    return allDestinations.filter(dest => dest.id !== currentSource);
  };

  const destinations = getDestinations();

  return (
    <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-gray-800 rounded-xl max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Card Preview */}
        <div className="p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <img
              src={imageUrl}
              alt={cardName}
              className="w-16 h-auto rounded-lg shadow-lg"
            />
            <div className="flex-1">
              <h3 className="text-white font-semibold text-sm">{cardName}</h3>
              <p className="text-gray-400 text-xs mt-1">
                {t.simulator?.scryChooseDestination || 'Choisir la destination'}
              </p>
            </div>
          </div>
        </div>

        {/* Destination Choices */}
        <div className="p-3 space-y-2">
          {destinations.map((dest) => (
            <button
              key={dest.id}
              onClick={() => onSelect(dest.id)}
              className="w-full flex items-center gap-3 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-all active:scale-95"
            >
              <div className={`w-10 h-10 ${dest.color} rounded-lg flex items-center justify-center text-2xl`}>
                {dest.icon}
              </div>
              <div className="flex-1 text-left">
                <p className="text-white font-medium text-sm">{dest.label}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Cancel Button */}
        <div className="p-3 border-t border-gray-700">
          <button
            onClick={onClose}
            className="w-full py-2 text-gray-400 hover:text-white transition-colors text-sm"
          >
            {t.simulator?.scryCancel || 'Annuler'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DraggableScryCard({ card, source }: { card: CardInGame; source: string }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `scry-${source}-${card.instanceId}`,
    data: { card, source: `scry_${source}` },
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`transition-all cursor-move ${
        isDragging ? 'opacity-30 scale-95' : 'hover:scale-105'
      }`}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="w-20 h-auto rounded-lg shadow-lg"
      />
    </div>
  );
}

// Mobile clickable card
function ClickableScryCard({
  card,
  source,
  index,
  onClick,
}: {
  card: CardInGame;
  source: string;
  index?: number;
  onClick: () => void;
}) {
  const { language } = useLanguage();
  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  return (
    <div className="relative" onClick={onClick}>
      <img
        src={imageUrl}
        alt={cardName}
        className="w-20 h-auto rounded-lg shadow-lg active:scale-95 transition-transform"
      />
      {(source === 'top' || source === 'bottom') && index !== undefined && (
        <div className="absolute -top-1 -left-1 w-5 h-5 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
          {index + 1}
        </div>
      )}
    </div>
  );
}

function DroppableScryZone({
  id,
  title,
  cards,
  bgColor,
  borderColor,
  children,
  isMobile,
  onCardClick,
}: {
  id: string;
  title: string;
  cards: CardInGame[];
  bgColor: string;
  borderColor: string;
  children?: React.ReactNode;
  isMobile?: boolean;
  onCardClick?: (card: CardInGame, source: ScryDestination) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const source = id.replace('scry_', '') as ScryDestination;

  if (isMobile) {
    // Mobile version: no drag & drop, no dashed borders
    return (
      <div className="rounded-lg border-2 border-gray-700 bg-gray-900/50 p-4 transition-all min-h-[150px]">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-white">{title}</h4>
          <div className="text-xs text-gray-400">({cards.length})</div>
        </div>

        {cards.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-gray-500 text-xs">
            {children}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {cards.map((card, index) => (
              <ClickableScryCard
                key={card.instanceId}
                card={card}
                source={source}
                index={index}
                onClick={() => onCardClick?.(card, source)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Desktop version: with drag & drop and dashed borders
  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border-2 border-dashed p-4 transition-all min-h-[150px] ${
        isOver ? `${borderColor} ${bgColor} shadow-lg` : 'border-gray-600 bg-gray-900/50'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <div className="text-xs text-gray-400">({cards.length})</div>
      </div>

      {cards.length === 0 ? (
        <div className="flex items-center justify-center h-20 text-gray-500 text-xs">
          {children}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {cards.map((card, index) => (
            <div key={card.instanceId} className="relative">
              <DraggableScryCard card={card} source={id.replace('scry_', '')} />
              {id === 'scry_top' || id === 'scry_bottom' ? (
                <div className="absolute -top-1 -left-1 w-5 h-5 bg-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                  {index + 1}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SimulatorScryPanel({
  scryState,
  onComplete,
  onCancel,
  onMoveCard,
}: SimulatorScryPanelProps) {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const [selectedCard, setSelectedCard] = useState<{ card: CardInGame; source: ScryDestination } | null>(null);

  const { viewedCards, toHand, toTop, toBottom, toInk, toDiscard } = scryState;
  const allSorted = viewedCards.length === 0;

  const handleCardClick = (card: CardInGame, source: ScryDestination) => {
    setSelectedCard({ card, source });
  };

  const handleDestinationSelect = (destination: ScryDestination) => {
    if (selectedCard && onMoveCard) {
      onMoveCard(selectedCard.card, destination);
    }
    setSelectedCard(null);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  return (
    <>
      <div
        className="fixed right-0 top-0 bottom-0 w-full sm:w-[90vw] md:w-[500px] lg:w-[450px] xl:w-[500px] bg-gray-800 shadow-2xl z-50 transform transition-transform duration-300 border-l-2 border-gray-700"
        style={{ transform: scryState.isActive ? 'translateX(0)' : 'translateX(100%)' }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="bg-gray-900 p-4 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                {t.simulator?.scryTitle || 'Regarder les cartes du deck'}
              </h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-sm text-gray-400 mt-2">
              {isMobile
                ? t.simulator?.scryInstructionMobile || 'Cliquez sur une carte pour choisir sa destination'
                : t.simulator?.scryInstruction || 'Glissez les cartes vers leur destination'}
            </p>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Viewed cards (to be sorted) */}
            <DroppableScryZone
              id="scry_viewed"
              title={t.simulator?.scryViewedCards || 'Cartes à trier'}
              cards={viewedCards}
              bgColor="bg-yellow-400/10"
              borderColor="border-yellow-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-yellow-400">
                {isMobile
                  ? t.simulator?.scryClickHere || 'Cliquez pour trier'
                  : t.simulator?.scryDropHere || 'Déposez des cartes ici'}
              </span>
            </DroppableScryZone>

            {/* To hand */}
            <DroppableScryZone
              id="scry_hand"
              title={`→ ${t.simulator?.scryToHand || 'Main'}`}
              cards={toHand}
              bgColor="bg-green-400/10"
              borderColor="border-green-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-green-400">
                {isMobile
                  ? t.simulator?.scryClickHere || 'Cliquez pour trier'
                  : t.simulator?.scryDropHere || 'Déposez des cartes ici'}
              </span>
            </DroppableScryZone>

            {/* To top of deck */}
            <DroppableScryZone
              id="scry_top"
              title={`↑ ${t.simulator?.scryToTop || 'Dessus du deck'}`}
              cards={toTop}
              bgColor="bg-blue-400/10"
              borderColor="border-blue-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-blue-400">{t.simulator?.scryTopHint || 'Remettre dessus (1ère carte = dessus)'}</span>
            </DroppableScryZone>

            {/* To bottom of deck */}
            <DroppableScryZone
              id="scry_bottom"
              title={`↓ ${t.simulator?.scryToBottom || 'Dessous du deck'}`}
              cards={toBottom}
              bgColor="bg-orange-400/10"
              borderColor="border-orange-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-orange-400">{t.simulator?.scryBottomHint || 'Remettre dessous (1ère carte = dessous)'}</span>
            </DroppableScryZone>

            {/* To ink zone */}
            <DroppableScryZone
              id="scry_ink"
              title={`💧 ${t.simulator?.scryToInk || 'Encre'}`}
              cards={toInk}
              bgColor="bg-cyan-400/10"
              borderColor="border-cyan-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-cyan-400">
                {isMobile
                  ? t.simulator?.scryClickHere || 'Cliquez pour trier'
                  : t.simulator?.scryDropHere || 'Déposez des cartes ici'}
              </span>
            </DroppableScryZone>

            {/* To discard */}
            <DroppableScryZone
              id="scry_discard"
              title={`🗑️ ${t.simulator?.scryToDiscard || 'Défausse'}`}
              cards={toDiscard}
              bgColor="bg-red-400/10"
              borderColor="border-red-400"
              isMobile={isMobile}
              onCardClick={handleCardClick}
            >
              <span className="text-red-400">
                {isMobile
                  ? t.simulator?.scryClickHere || 'Cliquez pour trier'
                  : t.simulator?.scryDropHere || 'Déposez des cartes ici'}
              </span>
            </DroppableScryZone>
          </div>

          {/* Footer */}
          <div className="bg-gray-900 p-4 border-t border-gray-700">
            {!allSorted && (
              <div className="text-sm text-yellow-400 mb-3 text-center">
                ⚠️ {t.simulator?.scryMustSortAll || 'Toutes les cartes doivent être triées'}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all"
              >
                {t.simulator?.scryCancel || 'Annuler'}
              </button>
              <button
                onClick={onComplete}
                disabled={!allSorted}
                className={`flex-1 px-4 py-3 font-semibold rounded-lg transition-all ${
                  allSorted
                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl'
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                {t.simulator?.scryValidate || 'Valider'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Destination Modal (Mobile only) */}
      {isMobile && selectedCard && (
        <DestinationModal
          card={selectedCard.card}
          currentSource={selectedCard.source}
          onSelect={handleDestinationSelect}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}

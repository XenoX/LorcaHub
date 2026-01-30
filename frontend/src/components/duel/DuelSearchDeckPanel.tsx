import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame } from '../../types/duel.types';
import type { SearchDeckAction } from '../../services/duelService';
import { DuelCard } from './DuelCard';
import { DuelActionButton } from './DuelActionButton';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardName, getLocalizedImageUrl } from '../../utils/cardImageUtils';
import {
  Search,
  Hand,
  Eye,
  Play,
  Droplet,
  Trash,
  X,
  ChevronLeft,
  ChevronRight,
  Monitor,
} from 'lucide-react';

// Hook to detect touch device
function useIsTouchDevice() {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);
}

interface DuelSearchDeckPanelProps {
  deck: CardInGame[];
  onAction: (cardId: string, action: SearchDeckAction) => void;
  onClose: () => void;
  onMinimize?: () => void;
}

export function DuelSearchDeckPanel({
  deck,
  onAction,
  onClose,
  onMinimize,
}: DuelSearchDeckPanelProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [zoomCard, setZoomCard] = useState<CardInGame | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTouchDevice = useIsTouchDevice();

  // Mouse drag scroll state
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const hasDraggedRef = useRef(false);

  // Long press handler for zoom on touch devices
  const handleTouchStart = useCallback((card: CardInGame) => {
    if (!isTouchDevice) return;
    longPressTimerRef.current = setTimeout(() => {
      setZoomCard(card);
    }, 400);
  }, [isTouchDevice]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleCardClick = useCallback((card: CardInGame) => {
    // Don't select card if we just finished dragging
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false;
      return;
    }
    if (selectedCard?.instanceId === card.instanceId) {
      setSelectedCard(null);
    } else {
      setSelectedCard(card);
    }
  }, [selectedCard]);

  const handleAction = useCallback((action: SearchDeckAction) => {
    if (selectedCard) {
      onAction(selectedCard.instanceId, action);
      setSelectedCard(null);
      onClose();
    }
  }, [selectedCard, onAction, onClose]);

  const handlePrevious = useCallback(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: -200,
        behavior: 'smooth',
      });
    }
  }, []);

  const handleNext = useCallback(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: 200,
        behavior: 'smooth',
      });
    }
  }, []);

  // Check if we can scroll in each direction
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = useCallback(() => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  }, []);

  // Update scroll buttons on scroll
  const handleScroll = useCallback(() => {
    updateScrollButtons();
  }, [updateScrollButtons]);

  // Initial check for scroll buttons
  useEffect(() => {
    updateScrollButtons();
  }, [deck.length, updateScrollButtons]);

  // Mouse drag scroll handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!carouselRef.current || isTouchDevice) return;
    setIsDragging(true);
    hasDraggedRef.current = false;
    dragStartRef.current = {
      x: e.pageX,
      scrollLeft: carouselRef.current.scrollLeft,
    };
    carouselRef.current.style.cursor = 'grabbing';
    carouselRef.current.style.userSelect = 'none';
  }, [isTouchDevice]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current || !carouselRef.current) return;
    e.preventDefault();
    const dx = e.pageX - dragStartRef.current.x;
    if (Math.abs(dx) > 5) {
      hasDraggedRef.current = true;
    }
    carouselRef.current.scrollLeft = dragStartRef.current.scrollLeft - dx;
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    if (!carouselRef.current) return;
    setIsDragging(false);
    dragStartRef.current = null;
    carouselRef.current.style.cursor = 'grab';
    carouselRef.current.style.userSelect = '';
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (isDragging) {
      handleMouseUp();
    }
  }, [isDragging, handleMouseUp]);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl p-6 max-w-5xl w-full max-h-[90vh] overflow-hidden border-2 border-gray-700 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Search className="w-6 h-6 text-amber-400" />
            <h2 className="text-xl font-bold text-white">
              {t.duel.searchDeck?.title || 'Search deck'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onMinimize && (
              <DuelActionButton
                onClick={onMinimize}
                icon={<Monitor className="w-4 h-4" />}
                label={t.duel.searchDeck?.viewBoard || 'View board'}
                color="gray"
                size="sm"
              />
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Carousel container with navigation */}
        <div className="relative flex-1">
          {/* Previous button */}
          {!isTouchDevice && canScrollLeft && (
            <button
              onClick={handlePrevious}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          {/* Cards carousel */}
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className={`flex gap-4 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800 pb-4 px-8 h-[340px] items-center ${
              !isTouchDevice ? 'cursor-grab' : ''
            } ${!isDragging ? 'snap-x snap-mandatory' : ''}`}
            style={{ scrollSnapType: isDragging ? 'none' : 'x mandatory' }}
          >
            {deck.map((card) => (
              <div
                key={card.instanceId}
                className={`flex-shrink-0 transition-all snap-center select-none ${
                  selectedCard?.instanceId === card.instanceId
                    ? 'ring-4 ring-amber-400 ring-offset-2 ring-offset-gray-900 rounded-lg scale-105'
                    : 'hover:scale-102'
                }`}
                onClick={() => handleCardClick(card)}
                onDragStart={(e) => e.preventDefault()}
                onTouchStart={isTouchDevice ? () => handleTouchStart(card) : undefined}
                onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
                onTouchMove={isTouchDevice ? handleTouchEnd : undefined}
              >
                <DuelCard
                  card={card}
                  size="large"
                  hideZoomButton={isTouchDevice}
                />
              </div>
            ))}
          </div>

          {/* Next button */}
          {!isTouchDevice && canScrollRight && (
            <button
              onClick={handleNext}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Action bar */}
        <div className="mt-4">
          <div className="flex flex-col gap-3">
            <div className="text-center">
              {selectedCard ? (
                <span className="text-amber-400 font-semibold text-lg">
                  {getCardName(selectedCard, language)}
                </span>
              ) : (
                <span className="text-gray-500 font-semibold text-lg">
                  {t.duel.searchDeck?.selectCardHint || 'Select a card'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              {/* Hand zone */}
              <div className="flex items-center gap-1 bg-gray-800/50 rounded-lg p-1">
                <DuelActionButton
                  onClick={() => handleAction('hand')}
                  icon={<Hand className="w-4 h-4" />}
                  label={t.duel.searchDeck?.toHand || 'To hand'}
                  color="blue"
                  disabled={!selectedCard}
                />
                <DuelActionButton
                  onClick={() => handleAction('hand-revealed')}
                  icon={<Eye className="w-4 h-4" />}
                  label={t.duel.searchDeck?.toHandRevealed || 'To hand (revealed)'}
                  color="amber"
                  disabled={!selectedCard}
                />
              </div>

              {/* Board */}
              <DuelActionButton
                onClick={() => handleAction('board')}
                icon={<Play className="w-4 h-4" />}
                label={t.duel.searchDeck?.toBoard || 'Play'}
                color="green"
                disabled={!selectedCard}
              />

              {/* Ink zone */}
              <div className="flex items-center gap-1 bg-gray-800/50 rounded-lg p-1">
                <DuelActionButton
                  onClick={() => handleAction('ink')}
                  icon={<Droplet className="w-4 h-4" />}
                  label={t.duel.searchDeck?.toInk || 'Ink'}
                  color="cyan"
                  disabled={!selectedCard}
                />
                <DuelActionButton
                  onClick={() => handleAction('ink-hidden')}
                  icon={<Droplet className="w-4 h-4" />}
                  label={t.duel.searchDeck?.toInkHidden || 'Ink (hidden)'}
                  color="orange"
                  disabled={!selectedCard}
                />
              </div>

              {/* Discard */}
              <DuelActionButton
                onClick={() => handleAction('discard')}
                icon={<Trash className="w-4 h-4" />}
                label={t.duel.searchDeck?.toDiscard || 'Discard'}
                color="red"
                disabled={!selectedCard}
              />
            </div>
          </div>
        </div>

        {/* Close button */}
        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
          >
            {t.duel.searchDeck?.close || 'Close'}
          </button>
        </div>
      </div>

      {/* Zoom modal for touch devices */}
      {zoomCard && createPortal(
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
          onClick={() => setZoomCard(null)}
        >
          <img
            src={getLocalizedImageUrl(zoomCard.card, language)}
            alt={getCardName(zoomCard, language)}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>,
        document.body
      )}
    </div>
  );
}

import { useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Card } from '../../types/card.types';
import { useProxy } from '../../contexts/ProxyContext';
import { LongPressPreview } from '../gestures/LongPressPreview';
import { ExternalLink, Loader2 } from 'lucide-react';
import { sortColors } from './ColorIcon';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../../utils/cardThumbnail';

interface CardItemProps {
  card: Card;
  onClick?: (card: Card) => void;
  /** Above-the-fold card: load eagerly with high priority (LCP) */
  priority?: boolean;
}

export function CardItem({ card, onClick, priority = false }: CardItemProps) {
  const { addCard, removeCard, isSelected } = useProxy();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [hoveredPosition, setHoveredPosition] = useState<{ x: number; y: number } | null>(null);

  // 3D tilt + foil effect state
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardTransform, setCardTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  const isLocation = card.type === 'LOCATION';

  // Callback ref to handle cached images immediately when component mounts
  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalHeight > 0) {
      setImageLoaded(true);
    }
  }, []);

  // Get the first available translation (should be requested language or English fallback)
  const translation = card.translations && card.translations.length > 0 ? card.translations[0] : null;

  if (!translation) {
    // Should not happen with backend fallback, but handle gracefully
    return null;
  }

  const handleClick = () => {
    if (onClick) {
      onClick(card);
    }
  };

  const handleAddToProxy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selected) {
      removeCard(card.id);
    } else {
      addCard(card.id, 1);
    }
  };

  const handleOpenInNewTab = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`/cards/${card.id}`, '_blank');
  };

  const selected = isSelected(card.id);

  const getColorHex = (color: string): string => {
    const colorMap: Record<string, string> = {
      'Amber': '#FFB800',
      'Amethyst': '#9B59B6',
      'Emerald': '#27AE60',
      'Ruby': '#E74C3C',
      'Sapphire': '#3498DB',
      'Steel': '#95A5A6',
    };
    return colorMap[color] || '#FFB800';
  };

  const colors = card.colors && card.colors.length > 0 ? sortColors(card.colors) : ['Amber'];
  const isMultiColor = colors.length > 1;

  // 3D tilt handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;

    const pxPercent = Math.round((x / rect.width) * 100);
    const pyPercent = Math.round((y / rect.height) * 100);

    setCardTransform({ rotateX, rotateY });
    setPointerPos({ x: pxPercent, y: pyPercent });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setCardTransform({ rotateX: 0, rotateY: 0 });
    setPointerPos({ x: 50, y: 50 });
  };

  // Preview content for long press
  const previewContent = (
    <img
      src={translation.imageUrl}
      alt={translation.fullName}
      className="max-w-[85vw] max-h-[75vh] rounded-xl shadow-2xl"
    />
  );

  // Location hover preview portal (desktop only)
  const previewWidth = 256; // w-64
  const previewOffset = 60;
  const showOnLeft = hoveredPosition ? (window.innerWidth - hoveredPosition.x) < (previewWidth + previewOffset + 20) : false;

  const locationPreview = hoveredPosition && isLocation && createPortal(
    <div
      className="fixed z-[9999] pointer-events-none hidden md:block"
      style={{
        left: showOnLeft ? `${hoveredPosition.x - previewOffset - previewWidth}px` : `${hoveredPosition.x + previewOffset}px`,
        top: `${hoveredPosition.y - 150}px`,
      }}
    >
      <img
        src={translation.imageUrl}
        alt={translation.fullName}
        className="w-64 rounded-lg shadow-2xl"
        style={{ transform: 'rotate(90deg)' }}
      />
    </div>,
    document.body
  );

  // Wrapper props for location hover (pointer events on outer div, outside transform context)
  const locationHoverProps = isLocation ? {
    onPointerEnter: (e: React.PointerEvent) => setHoveredPosition({ x: e.clientX, y: e.clientY }),
    onPointerMove: (e: React.PointerEvent) => setHoveredPosition({ x: e.clientX, y: e.clientY }),
    onPointerLeave: () => setHoveredPosition(null),
  } : {};

  // Foil overlay layers (shared between single and multi-color)
  const foilOverlay = (
    <>
      {/* Foil shine — holographic rainbow layer */}
      <div
        className="absolute inset-0 rounded-xl pointer-events-none"
        style={{
          backgroundImage: `repeating-linear-gradient(
            ${pointerPos.x * 3 - 100}deg,
            hsla(0, 100%, 60%, 0.5) 0%,
            hsla(40, 100%, 60%, 0.5) 8%,
            hsla(60, 100%, 60%, 0.5) 16%,
            hsla(120, 100%, 60%, 0.5) 28%,
            hsla(180, 100%, 60%, 0.5) 40%,
            hsla(220, 100%, 60%, 0.5) 52%,
            hsla(270, 100%, 60%, 0.5) 64%,
            hsla(320, 100%, 60%, 0.5) 78%,
            hsla(360, 100%, 60%, 0.5) 90%,
            hsla(0, 100%, 60%, 0.5) 100%
          )`,
          backgroundSize: '200% 200%',
          backgroundPosition: `${pointerPos.x}% ${pointerPos.y}%`,
          mixBlendMode: 'color-dodge',
          filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
          opacity: isHovering ? 0.6 : 0,
          transition: 'opacity 0.4s ease',
        }}
      />
      {/* Foil glare — radial light that follows cursor */}
      <div
        className="absolute inset-0 rounded-xl pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(
            farthest-corner circle at ${pointerPos.x}% ${pointerPos.y}%,
            rgba(255, 255, 255, 0.65) 10%,
            rgba(255, 255, 255, 0.2) 30%,
            rgba(0, 0, 0, 0.4) 70%
          )`,
          mixBlendMode: 'overlay',
          opacity: isHovering ? 0.5 : 0,
          transition: 'opacity 0.4s ease',
        }}
      />
    </>
  );

  if (isMultiColor) {
    const gradientColors = colors.map(getColorHex).join(', ');
    return (
      <div {...locationHoverProps}>
      <LongPressPreview previewContent={previewContent}>
      <div
        ref={cardRef}
        className={`w-full aspect-[488/681] relative cursor-pointer rounded-xl overflow-hidden group ${selected ? 'ring-4 ring-green-500' : ''}`}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: '800px' }}
      >
        <div
          className="w-full h-full transition-transform duration-200 ease-out"
          style={{
            transform: `rotateX(${cardTransform.rotateX}deg) rotateY(${cardTransform.rotateY}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Placeholder with fade-out animation */}
          <div
            className={`absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl flex items-center justify-center z-10 transition-opacity duration-500 ${
              imageLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100 animate-pulse'
            }`}
          >
            <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
          </div>
          {/* Image with fade-in animation */}
          <img
            ref={handleImgRef}
            src={getCardThumbnailUrl(translation.imageUrl)}
            alt={translation.fullName}
            onError={fallbackToOriginalImage}
            className={`w-full object-cover rounded-xl transition-opacity duration-500 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            loading={priority ? 'eager' : 'lazy'}
            {...(priority ? { fetchpriority: 'high' } : {})}
            onLoad={() => setImageLoaded(true)}
          />
          {/* Foil effect overlays */}
          {foilOverlay}
          {/* Gradient border overlay */}
          <div
            className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{
              background: `linear-gradient(135deg, ${gradientColors})`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: '4px',
            }}
          />
          {/* Glow effect */}
          <div
            className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none blur-xl"
            style={{
              background: `linear-gradient(135deg, ${gradientColors})`,
            }}
          />
          {/* Action buttons - top right */}
          <div className="absolute top-2 right-2 flex gap-1">
            {/* Open in new tab button */}
            <button
              onClick={handleOpenInNewTab}
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-gray-600 hover:scale-110 shadow-lg"
              aria-label="Open in new tab"
            >
              <ExternalLink className="w-6 h-6 text-white" />
            </button>
            {/* Proxy add button */}
            <button
              onClick={handleAddToProxy}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
                selected
                  ? 'bg-green-500 opacity-100 scale-100'
                  : 'bg-purple-600 opacity-0 group-hover:opacity-100 hover:bg-purple-500 hover:scale-110'
              } shadow-lg`}
              aria-label={selected ? "Remove from proxy list" : "Add to proxy list"}
            >
              {selected ? (
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
      </LongPressPreview>
      {locationPreview}
      </div>
    );
  }

  // Single color
  const ringColor = getColorHex(colors[0]);
  return (
    <div {...locationHoverProps}>
    <LongPressPreview previewContent={previewContent}>
    <div
      ref={cardRef}
      className={`w-full aspect-[488/681] relative cursor-pointer rounded-xl overflow-hidden group ${selected ? 'ring-4 ring-green-500' : ''}`}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '800px' }}
    >
      <div
        className="w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${cardTransform.rotateX}deg) rotateY(${cardTransform.rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Placeholder with fade-out animation */}
        <div
          className={`absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl flex items-center justify-center z-10 transition-opacity duration-500 ${
            imageLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100 animate-pulse'
          }`}
        >
          <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
        </div>
        {/* Color border overlay */}
        <div
          className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{
            background: ringColor,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            padding: '4px',
          }}
        />
        {/* Image with fade-in animation */}
        <img
          ref={handleImgRef}
          src={getCardThumbnailUrl(translation.imageUrl)}
          alt={translation.fullName}
          onError={fallbackToOriginalImage}
          className={`w-full object-cover rounded-xl transition-opacity duration-500 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading={priority ? 'eager' : 'lazy'}
          {...(priority ? { fetchpriority: 'high' } : {})}
          onLoad={() => setImageLoaded(true)}
        />
        {/* Foil effect overlays */}
        {foilOverlay}
        {/* Action buttons - top right */}
        <div className="absolute top-2 right-2 flex gap-1">
          {/* Open in new tab button */}
          <button
            onClick={handleOpenInNewTab}
            className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 bg-gray-700 opacity-0 group-hover:opacity-100 hover:bg-gray-600 hover:scale-110 shadow-lg"
            aria-label="Open in new tab"
          >
            <ExternalLink className="w-6 h-6 text-white" />
          </button>
          {/* Proxy add button */}
          <button
            onClick={handleAddToProxy}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
              selected
                ? 'bg-green-500 opacity-100 scale-100'
                : 'bg-purple-600 opacity-0 group-hover:opacity-100 hover:bg-purple-500 hover:scale-110'
            } shadow-lg`}
            aria-label={selected ? "Remove from proxy list" : "Add to proxy list"}
          >
            {selected ? (
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
    </LongPressPreview>
    {locationPreview}
    </div>
  );
}

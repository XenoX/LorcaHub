import { useState, useRef, useCallback } from 'react';

interface PinchZoomImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

const LONG_PRESS_DELAY = 400; // ms

export function PinchZoomImage({ src, alt, className = '', style = {} }: PinchZoomImageProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isZooming, setIsZooming] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartPosRef = useRef({ x: 0, y: 0 });
  const lastPositionRef = useRef({ x: 0, y: 0 });

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const toggleZoom = useCallback(() => {
    if (scale > 1) {
      // Reset zoom
      setScale(1);
      setPosition({ x: 0, y: 0 });
      lastPositionRef.current = { x: 0, y: 0 };
      setIsZooming(false);
    } else {
      // Zoom in
      setScale(2.5);
      setIsZooming(true);
      // Vibrate if supported
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
    }
  }, [scale]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };

    // Start long press timer
    longPressTimerRef.current = setTimeout(() => {
      toggleZoom();
    }, LONG_PRESS_DELAY);

    if (scale > 1) {
      setIsDragging(true);
    }
  }, [scale, toggleZoom]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const deltaY = Math.abs(touch.clientY - touchStartPosRef.current.y);

    // Cancel long press if finger moved
    if (deltaX > 10 || deltaY > 10) {
      clearLongPressTimer();
    }

    // Handle drag when zoomed
    if (scale > 1 && isDragging) {
      const moveX = touch.clientX - touchStartPosRef.current.x;
      const moveY = touch.clientY - touchStartPosRef.current.y;

      const bounds = (scale - 1) * 100;
      const newX = Math.min(Math.max(lastPositionRef.current.x + moveX, -bounds), bounds);
      const newY = Math.min(Math.max(lastPositionRef.current.y + moveY, -bounds), bounds);

      setPosition({ x: newX, y: newY });
    }
  }, [scale, isDragging, clearLongPressTimer]);

  const handleTouchEnd = useCallback(() => {
    clearLongPressTimer();
    setIsDragging(false);
    lastPositionRef.current = position;
  }, [clearLongPressTimer, position]);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`overflow-hidden touch-manipulation ${className}`}
      style={{
        ...style,
        cursor: scale > 1 ? 'grab' : 'default',
      }}
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain transition-transform duration-200"
        style={{
          transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
          transformOrigin: 'center center',
        }}
        draggable={false}
      />
      {/* Zoom indicator */}
      {isZooming && (
        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
          {Math.round(scale * 100)}%
        </div>
      )}
    </div>
  );
}

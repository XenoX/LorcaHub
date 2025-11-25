import { useState, useRef, useCallback, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface LongPressPreviewProps {
  children: ReactNode;
  previewContent: ReactNode;
  delay?: number;
  disabled?: boolean;
}

const LONG_PRESS_DELAY = 500; // ms

export function LongPressPreview({
  children,
  previewContent,
  delay = LONG_PRESS_DELAY,
  disabled = false,
}: LongPressPreviewProps) {
  const [showPreview, setShowPreview] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const isLongPressRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled) return;

      const touch = e.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
      isLongPressRef.current = false;

      timerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        setShowPreview(true);

        // Vibrate if supported
        if (navigator.vibrate) {
          navigator.vibrate(50);
        }
      }, delay);
    },
    [delay, disabled]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (disabled) return;

      const touch = e.touches[0];
      const deltaX = Math.abs(touch.clientX - touchStartRef.current.x);
      const deltaY = Math.abs(touch.clientY - touchStartRef.current.y);

      // Cancel if finger moved too much (scrolling)
      if (deltaX > 10 || deltaY > 10) {
        clearTimer();
        if (showPreview) {
          setShowPreview(false);
        }
      }
    },
    [clearTimer, disabled, showPreview]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      clearTimer();

      if (isLongPressRef.current) {
        // Prevent click event after long press
        e.preventDefault();
      }

      setShowPreview(false);
      isLongPressRef.current = false;
    },
    [clearTimer]
  );

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    // Prevent context menu on long press
    if (isLongPressRef.current) {
      e.preventDefault();
    }
  }, []);

  return (
    <>
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onContextMenu={handleContextMenu}
        className="touch-manipulation"
      >
        {children}
      </div>

      {/* Preview Portal */}
      {showPreview &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
            onTouchEnd={() => setShowPreview(false)}
          >
            <div
              className="animate-scale-in"
              style={{
                maxWidth: '90vw',
                maxHeight: '80vh',
              }}
            >
              {previewContent}
            </div>
            <div className="absolute bottom-8 text-gray-400 text-sm">
              Relâchez pour fermer
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

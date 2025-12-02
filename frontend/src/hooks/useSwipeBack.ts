import { useEffect, useRef } from 'react';
import { useIsMobileDevice } from './useIsMobileDevice';

interface SwipeBackOptions {
  onSwipeBack: () => void;
  threshold?: number; // Minimum distance in pixels to trigger swipe (default: 100)
  edgeWidth?: number; // Width from left edge where swipe must start (default: 50)
  enabled?: boolean; // Allow disabling the swipe (default: true)
}

/**
 * Hook to detect left-to-right swipe gesture from the left edge of the screen
 * Useful for "back" navigation on mobile PWA
 */
export function useSwipeBack({
  onSwipeBack,
  threshold = 100,
  edgeWidth = 50,
  enabled = true,
}: SwipeBackOptions) {
  const isMobile = useIsMobileDevice();
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isSwipeFromEdge = useRef(false);

  useEffect(() => {
    if (!isMobile || !enabled) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      // Only track swipes that start from the left edge
      if (touch.clientX <= edgeWidth) {
        touchStartX.current = touch.clientX;
        touchStartY.current = touch.clientY;
        isSwipeFromEdge.current = true;
      } else {
        isSwipeFromEdge.current = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      // Prevent default only if we're tracking a swipe from edge
      // and the swipe is more horizontal than vertical
      if (!isSwipeFromEdge.current || touchStartX.current === null || touchStartY.current === null) {
        return;
      }

      const touch = e.touches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = Math.abs(touch.clientY - touchStartY.current);

      // If horizontal movement is greater than vertical, it's a horizontal swipe
      if (deltaX > 30 && deltaX > deltaY) {
        // We could prevent default here to stop scrolling, but it may interfere with other gestures
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isSwipeFromEdge.current || touchStartX.current === null || touchStartY.current === null) {
        touchStartX.current = null;
        touchStartY.current = null;
        isSwipeFromEdge.current = false;
        return;
      }

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = Math.abs(touch.clientY - touchStartY.current);

      // Check if swipe is primarily horizontal and exceeds threshold
      if (deltaX >= threshold && deltaX > deltaY * 2) {
        onSwipeBack();
      }

      touchStartX.current = null;
      touchStartY.current = null;
      isSwipeFromEdge.current = false;
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isMobile, enabled, threshold, edgeWidth, onSwipeBack]);
}

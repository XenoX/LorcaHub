import { useEffect, useState, useCallback } from 'react';
import { useMobileMenu } from '@/contexts/MobileMenuContext';

const SWIPE_THRESHOLD = 50; // Minimum distance to trigger swipe
const EDGE_WIDTH = 50; // Width of the edge zone for opening (increased for better PWA support)

export function SwipeHandler() {
  const { isOpen, open, close } = useMobileMenu();
  const [isMobile, setIsMobile] = useState(false);

  // Check if we're on mobile/tablet
  const checkMobile = useCallback(() => {
    // Check both width and touch capability for PWA support
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmallScreen = window.innerWidth < 768;
    // In PWA standalone mode, always enable on touch devices
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                         (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsMobile(isSmallScreen || (hasTouch && isStandalone));
  }, []);

  useEffect(() => {
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [checkMobile]);

  useEffect(() => {
    if (!isMobile) return;

    let startX = 0;
    let startY = 0;
    let startedFromEdge = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      // Check if touch started from the right edge (for opening menu)
      startedFromEdge = startX >= window.innerWidth - EDGE_WIDTH;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const deltaX = endX - startX;
      const deltaY = endY - startY;

      // Only trigger if horizontal movement is greater than vertical
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > SWIPE_THRESHOLD) {
        if (deltaX < 0 && startedFromEdge && !isOpen) {
          // Swipe left from right edge -> open menu
          open();
        } else if (deltaX > 0 && isOpen) {
          // Swipe right when menu is open -> close menu
          close();
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isMobile, isOpen, open, close]);

  // This component doesn't render anything visible
  return null;
}

import { useEffect } from 'react';
import { useMobileMenu } from '@/contexts/MobileMenuContext';

const SWIPE_THRESHOLD = 50; // Minimum distance to trigger swipe
const EDGE_WIDTH = 30; // Width of the edge zone for opening (from left edge)

export function SwipeHandler() {
  const { isOpen, open, close } = useMobileMenu();

  useEffect(() => {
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

    // Only add listeners on mobile
    if (window.innerWidth < 768) {
      document.addEventListener('touchstart', handleTouchStart, { passive: true });
      document.addEventListener('touchend', handleTouchEnd, { passive: true });
    }

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isOpen, open, close]);

  // This component doesn't render anything visible
  return null;
}

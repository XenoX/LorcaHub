import { useState, useEffect } from 'react';

/**
 * Detect if device is touch-based (mobile/tablet)
 */
const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

/**
 * Hook to determine if drag & drop mode should be enabled in the simulator
 *
 * Logic:
 * - Below 1024px: Always click mode (no drag & drop)
 * - Above 1024px:
 *   - Touch device: Click mode
 *   - Non-touch device (desktop): Drag & drop mode
 *
 * @returns { useDragMode: boolean, isSmallScreen: boolean, isTouchDevice: boolean }
 */
export function useSimulatorDragMode() {
  const [state, setState] = useState({
    useDragMode: false,
    isSmallScreen: true,
    isTouch: false,
  });

  useEffect(() => {
    const checkMode = () => {
      const isSmallScreen = window.innerWidth < 1024;
      const isTouch = isTouchDevice();

      // Drag mode only enabled on large screens AND non-touch devices
      const useDragMode = !isSmallScreen && !isTouch;

      setState({ useDragMode, isSmallScreen, isTouch });
    };

    // Initial check
    checkMode();

    // Add event listener for window resize
    window.addEventListener('resize', checkMode);

    // Cleanup
    return () => window.removeEventListener('resize', checkMode);
  }, []);

  return state;
}

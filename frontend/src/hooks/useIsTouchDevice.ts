import { useState, useEffect } from 'react';

/**
 * Hook to detect if the device has touch capability
 * @returns true if the device supports touch events
 */
export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    check();
  }, []);

  return isTouch;
}

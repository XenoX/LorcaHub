import { useState, useEffect } from 'react';

export type InputMethod = 'mouse' | 'touch' | 'unknown';

/**
 * Hook to detect the real input method based on user interactions.
 * Unlike useIsTouchDevice which detects capability, this detects actual usage.
 * Useful for hybrid devices (laptops with touch, iPad with trackpad).
 */
export function useInputMethod(): InputMethod {
  const [method, setMethod] = useState<InputMethod>('unknown');

  useEffect(() => {
    const handleTouchStart = () => setMethod('touch');

    const handleMouseMove = (e: MouseEvent) => {
      // Ignore simulated events from touch (Chrome/Safari)
      if ((e as any).sourceCapabilities?.firesTouchEvents) return;
      setMethod('mouse');
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setMethod('touch');
      } else if (e.pointerType === 'mouse') {
        setMethod('mouse');
      }
    };

    // Use PointerEvent if available (more accurate)
    if (window.PointerEvent) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    } else {
      window.addEventListener('touchstart', handleTouchStart, { passive: true });
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return method;
}

// Module-level override for forcing touch mode from duel options
let forceTouchModeOverride = false;

export function setForceTouchMode(value: boolean) {
  forceTouchModeOverride = value;
}

/**
 * Hook to detect if the user is currently using touch input.
 * Falls back to capability detection if no interaction has occurred yet.
 * Respects forceTouchMode override when enabled.
 * @returns true if the user is using touch input
 */
export function useIsTouchDevice(): boolean {
  const method = useInputMethod();
  if (forceTouchModeOverride) return true;
  // If unknown, fallback to capability detection
  if (method === 'unknown') {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }
  return method === 'touch';
}

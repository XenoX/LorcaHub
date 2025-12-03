import { useSwipeBack } from '../../hooks/useSwipeBack';

/**
 * Global component to handle swipe-to-go-back gesture on mobile
 * Place this inside the Router context in App.tsx
 */
export function SwipeBackHandler() {
  useSwipeBack();
  return null;
}

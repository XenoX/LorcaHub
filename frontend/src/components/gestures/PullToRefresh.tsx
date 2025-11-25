import { useState, useRef, type ReactNode } from 'react';
import { useDrag } from '@use-gesture/react';

interface PullToRefreshProps {
  children: ReactNode;
  onRefresh: () => Promise<void>;
  disabled?: boolean;
}

const PULL_THRESHOLD = 80; // Distance to trigger refresh
const MAX_PULL = 120; // Maximum pull distance

export function PullToRefresh({ children, onRefresh, disabled = false }: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const bind = useDrag(
    ({ movement: [, my], down, cancel }) => {
      // Only allow pull when at top of page
      if (window.scrollY > 0 || disabled || isRefreshing) {
        cancel();
        return;
      }

      if (down) {
        // Only allow downward pull
        if (my > 0) {
          setPullDistance(Math.min(my * 0.5, MAX_PULL));
        }
      } else {
        // On release
        if (pullDistance >= PULL_THRESHOLD) {
          setIsRefreshing(true);
          onRefresh().finally(() => {
            setIsRefreshing(false);
            setPullDistance(0);
          });
        } else {
          setPullDistance(0);
        }
      }
    },
    {
      axis: 'y',
      filterTaps: true,
      pointer: { touch: true },
    }
  );

  const progress = Math.min(pullDistance / PULL_THRESHOLD, 1);
  const shouldShow = pullDistance > 10 || isRefreshing;

  return (
    <div ref={containerRef} {...bind()} style={{ touchAction: 'pan-x pan-y' }}>
      {/* Pull indicator */}
      {shouldShow && (
        <div
          className="flex justify-center items-center overflow-hidden transition-all"
          style={{ height: isRefreshing ? 50 : pullDistance }}
        >
          <div
            className={`flex items-center gap-2 text-gray-400 ${isRefreshing ? 'animate-pulse' : ''}`}
            style={{
              transform: `rotate(${progress * 180}deg)`,
              opacity: progress
            }}
          >
            {isRefreshing ? (
              <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            )}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

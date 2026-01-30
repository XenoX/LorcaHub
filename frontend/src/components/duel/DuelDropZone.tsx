import { useDroppable } from '@dnd-kit/core';

type DropZoneColor = 'green' | 'cyan' | 'orange' | 'yellow' | 'red' | 'purple';

interface DuelDropZoneProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: DropZoneColor;
  isVisible: boolean;
  className?: string;
  children?: React.ReactNode;
}

const colorClasses: Record<DropZoneColor, { base: string; hover: string; border: string }> = {
  green: {
    base: 'bg-green-500/10',
    hover: 'bg-green-500/25 border-green-400',
    border: 'border-green-500/50',
  },
  cyan: {
    base: 'bg-cyan-500/10',
    hover: 'bg-cyan-500/25 border-cyan-400',
    border: 'border-cyan-500/50',
  },
  orange: {
    base: 'bg-orange-500/10',
    hover: 'bg-orange-500/25 border-orange-400',
    border: 'border-orange-500/50',
  },
  yellow: {
    base: 'bg-yellow-500/10',
    hover: 'bg-yellow-500/25 border-yellow-400',
    border: 'border-yellow-500/50',
  },
  red: {
    base: 'bg-red-500/10',
    hover: 'bg-red-500/25 border-red-400',
    border: 'border-red-500/50',
  },
  purple: {
    base: 'bg-purple-500/10',
    hover: 'bg-purple-500/25 border-purple-400',
    border: 'border-purple-500/50',
  },
};

/**
 * Reusable drop zone component for drag & drop during duel
 * Displays an overlay on various zones (board, discard, deck, ink) when dragging a card from hand
 */
export function DuelDropZone({
  id,
  label,
  icon,
  color,
  isVisible,
  className = '',
  children,
}: DuelDropZoneProps) {
  const { isOver, setNodeRef } = useDroppable({ id });

  if (!isVisible) {
    return children ? <>{children}</> : null;
  }

  const colors = colorClasses[color];
  const isHovered = isOver;

  return (
    <div
      ref={setNodeRef}
      className={`absolute inset-0 z-50 flex items-center justify-center transition-all duration-150 rounded-lg border border-dashed ${
        isHovered
          ? `${colors.hover}`
          : `${colors.base} ${colors.border}`
      } ${className}`}
    >
      <div className={`flex flex-col items-center gap-1 bg-black/60 px-3 py-2 rounded transition-opacity ${isHovered ? 'opacity-100' : 'opacity-80'}`}>
        <div className="text-white">{icon}</div>
        <span className="text-xs font-semibold text-white">{label}</span>
      </div>
      {children}
    </div>
  );
}

/**
 * Smaller drop zone variant for stacked zones (deck positions, ink types)
 */
interface DuelDropZoneCompactProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: DropZoneColor;
  isVisible: boolean;
  className?: string;
  horizontal?: boolean; // If true, icon and label are side by side
}

export function DuelDropZoneCompact({
  id,
  label,
  icon,
  color,
  isVisible,
  className = '',
  horizontal = false,
}: DuelDropZoneCompactProps) {
  const { isOver, setNodeRef } = useDroppable({ id });

  if (!isVisible) {
    return null;
  }

  const colors = colorClasses[color];
  const isHovered = isOver;

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed transition-all duration-150 ${
        isHovered
          ? `${colors.hover}`
          : `${colors.base} ${colors.border}`
      } ${className}`}
    >
      <div className={`flex ${horizontal ? 'flex-row gap-2' : 'flex-col gap-1'} items-center justify-center bg-black/60 px-3 py-2 rounded transition-opacity ${isHovered ? 'opacity-100' : 'opacity-80'}`}>
        <div className="text-white">{icon}</div>
        <span className="text-xs font-semibold text-white whitespace-nowrap">{label}</span>
      </div>
    </div>
  );
}

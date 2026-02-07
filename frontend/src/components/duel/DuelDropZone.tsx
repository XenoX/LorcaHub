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
    hover: 'bg-green-500/50 border-green-300 shadow-[0_0_20px_rgba(34,197,94,0.5)]',
    border: 'border-green-500/50',
  },
  cyan: {
    base: 'bg-cyan-500/10',
    hover: 'bg-cyan-500/50 border-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.5)]',
    border: 'border-cyan-500/50',
  },
  orange: {
    base: 'bg-orange-500/10',
    hover: 'bg-orange-500/50 border-orange-300 shadow-[0_0_20px_rgba(249,115,22,0.5)]',
    border: 'border-orange-500/50',
  },
  yellow: {
    base: 'bg-yellow-500/10',
    hover: 'bg-yellow-500/50 border-yellow-300 shadow-[0_0_20px_rgba(234,179,8,0.5)]',
    border: 'border-yellow-500/50',
  },
  red: {
    base: 'bg-red-500/10',
    hover: 'bg-red-500/50 border-red-300 shadow-[0_0_20px_rgba(239,68,68,0.5)]',
    border: 'border-red-500/50',
  },
  purple: {
    base: 'bg-purple-500/10',
    hover: 'bg-purple-500/50 border-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.5)]',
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
      className={`absolute inset-0 z-50 flex items-center justify-center transition-all duration-150 rounded-lg border-2 border-dashed ${
        isHovered
          ? `${colors.hover} backdrop-blur-sm scale-[1.02]`
          : `${colors.base} ${colors.border}`
      } ${className}`}
    >
      <div className={`flex flex-col items-center gap-1 px-4 py-3 rounded-lg transition-all ${isHovered ? 'bg-black/80 scale-110' : 'bg-black/60'}`}>
        <div className="text-white">{icon}</div>
        <span className={`font-semibold text-white ${isHovered ? 'text-sm' : 'text-xs'}`}>{label}</span>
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
      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed transition-all duration-150 ${
        isHovered
          ? `${colors.hover} scale-110`
          : `${colors.base} ${colors.border}`
      } ${className}`}
    >
      <div className={`flex ${horizontal ? 'flex-row gap-2' : 'flex-col gap-1'} items-center justify-center px-3 py-2 rounded transition-all ${isHovered ? 'bg-black/90 scale-105' : 'bg-black/60'}`}>
        <div className={`text-white ${isHovered ? 'scale-125' : ''}`}>{icon}</div>
        <span className={`font-semibold text-white whitespace-nowrap ${isHovered ? 'text-sm' : 'text-xs'}`}>{label}</span>
      </div>
    </div>
  );
}

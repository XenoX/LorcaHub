import { useState } from 'react';
import { useIsTouchDevice } from '../../hooks/useInputMethod';

// Color style mappings
const COLOR_STYLES = {
  green: { accent: 'border-green-500', hover: 'border-green-400 bg-green-500/20' },
  cyan: { accent: 'border-cyan-500', hover: 'border-cyan-400 bg-cyan-500/20' },
  orange: { accent: 'border-orange-500', hover: 'border-orange-400 bg-orange-500/20' },
  yellow: { accent: 'border-yellow-500', hover: 'border-yellow-400 bg-yellow-500/20' },
  red: { accent: 'border-red-500', hover: 'border-red-400 bg-red-500/20' },
  purple: { accent: 'border-purple-500', hover: 'border-purple-400 bg-purple-500/20' },
  blue: { accent: 'border-blue-500', hover: 'border-blue-400 bg-blue-500/20' },
  amber: { accent: 'border-amber-500', hover: 'border-amber-400 bg-amber-500/20' },
  gray: { accent: 'border-gray-500', hover: 'border-gray-400 bg-gray-500/20' },
} as const;

export type DuelActionButtonColor = keyof typeof COLOR_STYLES;

interface DuelActionButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  color: DuelActionButtonColor;
  shortcut?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  suffix?: React.ReactNode;
}

/**
 * Unified action button for duel interface.
 * Uses a consistent border-based style with hover effects.
 */
export function DuelActionButton({
  onClick,
  icon,
  label,
  color,
  shortcut,
  disabled = false,
  size = 'md',
  className = '',
  suffix,
}: DuelActionButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const isTouchDevice = useIsTouchDevice();
  const styles = COLOR_STYLES[color];

  const sizeClasses = size === 'sm'
    ? 'px-2 py-1 text-xs gap-1.5'
    : 'px-4 py-2 text-base gap-2.5';

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-5 h-5';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`flex items-center ${sizeClasses} rounded-md border-2 backdrop-blur-sm transition-all duration-150 cursor-pointer ${
        disabled
          ? 'opacity-50 cursor-not-allowed border-gray-600 bg-gray-900/80'
          : isHovered
            ? `${styles.hover} scale-105 shadow-lg shadow-white/20`
            : `${styles.accent} bg-gray-900/80`
      } ${className}`}
    >
      <span className={`text-white ${iconSize} flex items-center justify-center`}>
        {icon}
      </span>
      <span className="text-white font-medium whitespace-nowrap">
        {label}
      </span>
      {suffix && (
        <span className="text-white/70">
          {suffix}
        </span>
      )}
      {shortcut && !isTouchDevice && (
        <kbd className="text-[10px] text-white/70 bg-white/10 px-1.5 py-0.5 rounded">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}

// Export color styles for use in other components
export { COLOR_STYLES };
